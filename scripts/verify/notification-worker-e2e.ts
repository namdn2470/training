/**
 * BE-1.7 Turn B4b — Runtime worker E2E verification.
 *
 * Runs the REAL NotificationDeliveryService + dispatch handler against a
 * REAL PostgreSQL database, using a psql-backed adapter that speaks the
 * SECURITY DEFINER RPCs. Exercises: DELIVERED / RETRY / FAILED / TIMED_OUT /
 * CANCELLED scenarios and verifies terminal DB state per delivery.
 */
process.env.NODE_ENV = "test";

import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { NotificationDeliveryService } from "../../src/server/notifications/notification-delivery-service.server";
import { createNotificationProviderRegistry } from "../../src/server/notifications/providers/notification-provider-registry.server";
import { InMemoryTestNotificationProvider } from "../../src/server/notifications/providers/in-memory-test-notification-provider.server";
import { createNotificationDispatchHandler } from "../../src/server/background-jobs/handlers/notification-delivery-dispatch";
import { ok, err, type Result } from "../../src/application/common";
import type {
  NotificationDeliveryRepository,
  DeliveryClaim,
  ClaimDeliveryInput,
  RecordAttemptInput,
} from "../../src/server/notifications/contracts/notification-delivery.server";

const client = new Client();

async function q<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  try {
    const r = await client.query(sql, params);
    return r.rows as T[];
  } catch (e: unknown) {
    console.error(
      "SQL failed:",
      sql.slice(0, 120),
      "params:",
      params.length,
      "err:",
      (e as Error).message,
    );
    throw e;
  }
}

// ---------------------------------------------------------------------------
// psql-backed repository adapter — thin wrapper over trusted RPCs.
// ---------------------------------------------------------------------------
const repo: NotificationDeliveryRepository = {
  async claim(input: ClaimDeliveryInput): Promise<Result<readonly DeliveryClaim[]>> {
    try {
      const rows = await q(
        `SELECT delivery_id, notification_id, recipient_id, channel, attempt_number, lease_expires_at
           FROM notification_deliveries_claim($1::notification_channel, $2::uuid, $3, $4)`,
        [input.channel, input.workerId, input.leaseSeconds, input.batchSize],
      );
      return ok(
        rows.map((r) => ({
          deliveryId: r.delivery_id,
          notificationId: r.notification_id,
          recipientId: r.recipient_id,
          channel: r.channel,
          attemptNumber: r.attempt_number,
          leaseExpiresAt: (r.lease_expires_at as Date).toISOString(),
        })),
      );
    } catch (e: unknown) {
      return err({ code: "claim_failed", message: String((e as Error).message ?? e) });
    }
  },
  async recordAttempt(input: RecordAttemptInput): Promise<Result<void>> {
    try {
      if (input.status === "STARTED") {
        await q(`SELECT notification_delivery_start_attempt($1::uuid, $2::uuid, $3)`, [
          input.deliveryId,
          input.workerId,
          input.attemptNumber,
        ]);
      } else {
        await q(
          `SELECT notification_delivery_complete_attempt(
             $1::uuid, $2::uuid, $3,
             $4::notification_attempt_status,
             $5, $6, $7, $8, $9, $10,
             $11::notification_delivery_status, $12::timestamptz)`,
          [
            input.deliveryId,
            input.workerId,
            input.attemptNumber,
            input.status,
            input.providerCode,
            input.providerMessageId,
            null /* provider_response_code */,
            input.providerErrorCode,
            input.providerErrorMessage,
            input.durationMs,
            input.nextStatus,
            input.nextRetryAt,
          ],
        );
      }
      return ok(undefined);
    } catch (e: unknown) {
      return err({ code: "record_failed", message: String((e as Error).message ?? e) });
    }
  },
  async extendLease(): Promise<Result<string>> {
    return ok(new Date().toISOString());
  },
};

// ---------------------------------------------------------------------------
// Seed helpers
// ---------------------------------------------------------------------------
async function seedDelivery(): Promise<{ notificationId: string; deliveryId: string }> {
  const [ntype] = await q<Record<string, unknown>>(
    `SELECT id FROM notification_types WHERE notification_key='security.role-assignment.granted.v1'`,
  );
  const [n] = await q<Record<string, unknown>>(
    `INSERT INTO notifications
       (notification_type_id, notification_name, notification_version, notification_key, category, severity, priority, payload_hash, notification_hash, locale)
     SELECT id, notification_name, notification_version, notification_key, category, default_severity, default_priority,
            'ph_'||gen_random_uuid()::text, 'nh_'||gen_random_uuid()::text, 'vi'
       FROM notification_types WHERE id=$1
     RETURNING id`,
    [ntype.id],
  );
  const [r] = await q<Record<string, unknown>>(
    `INSERT INTO notification_recipients (notification_id, recipient_type, recipient_user_id, resolved_user_id)
     VALUES ($1,'USER','21562744-a1fe-41eb-a874-15985ff995bd','21562744-a1fe-41eb-a874-15985ff995bd')
     RETURNING id`,
    [n.id],
  );
  const [d] = await q<Record<string, unknown>>(
    `INSERT INTO notification_deliveries (notification_id, notification_recipient_id, channel, status)
     VALUES ($1, $2, 'EMAIL', 'PENDING') RETURNING id`,
    [n.id, r.id],
  );
  return { notificationId: n.id, deliveryId: d.id };
}

// ---------------------------------------------------------------------------
// Main scenarios
// ---------------------------------------------------------------------------
type Scenario = { name: string; script: unknown; expectStatus: string; expectAttempt: string };

async function runScenario(s: Scenario, workerId: string) {
  const { deliveryId, notificationId } = await seedDelivery();

  const registry = createNotificationProviderRegistry();
  const provider = new InMemoryTestNotificationProvider("EMAIL");
  provider.script(s.script);
  registry.register(provider);

  const service = new NotificationDeliveryService({
    repository: repo,
    registry,
    workerId,
    leaseSeconds: 60,
    batchSize: 10,
    perAttemptTimeoutMs: s.name === "TIMED_OUT" ? 200 : 20_000,
    resolver: {
      resolve: async (c) => ({
        deliveryId: c.deliveryId,
        notificationId: c.notificationId,
        recipientId: c.recipientId,
        tenantId: null,
        channel: c.channel,
        attemptNumber: c.attemptNumber,
        typeKey: "security.role-assignment.granted.v1",
        subject: "s",
        body: "b",
        actionUrl: null,
        target: "test@example.com",
        locale: "vi-VN",
        variables: {},
        correlationId: null,
      }),
    },
  });

  const handler = createNotificationDispatchHandler({ resolveService: () => service });
  const ac = new AbortController();
  if (s.name === "CANCELLED") setTimeout(() => ac.abort(), 30);

  const result = await handler.execute({
    jobId: "job-" + s.name,
    jobKey: "notification.dispatch.v1",
    jobVersion: 1,
    attemptNumber: 1,
    tenantId: null,
    correlationId: null,
    payload: { channel: "EMAIL" },
    headers: {},
    deadlineAt: null,
    leaseVersion: 1,
    reportProgress: async () => {},
    signal: ac.signal,
  });

  const [d] = await q<Record<string, unknown>>(
    `SELECT status, attempt_count FROM notification_deliveries WHERE id=$1`,
    [deliveryId],
  );
  const attempts = await q<Record<string, unknown>>(
    `SELECT status, provider_response_code, error_code
       FROM notification_delivery_attempts WHERE notification_delivery_id=$1 ORDER BY attempt_number, started_at`,
    [deliveryId],
  );

  const pass = d.status === s.expectStatus && attempts.some((a) => a.status === s.expectAttempt);

  // Cleanup skipped: sandbox_exec lacks DELETE on notification_delivery_attempts (RESTRICT FK).
  // Test rows are harmless; they carry the E2E worker id and can be pruned separately.

  return {
    scenario: s.name,
    handlerOutcome: result.outcome,
    handlerSummary:
      (result as { resultSummary?: unknown; errorSummary?: unknown }).resultSummary ??
      (result as { resultSummary?: unknown; errorSummary?: unknown }).errorSummary,
    dbStatus: d.status,
    attempts: attempts.map((a) => a.status),
    pass,
  };
}

async function main() {
  await client.connect();

  // Create a dedicated worker
  const workerId = randomUUID();
  await q(
    `INSERT INTO background_workers (id, worker_name, worker_instance_id, status, started_at, supported_job_keys, supported_queues)
     VALUES ($1::uuid, 'rt-e2e', $2, 'ACTIVE', now(), ARRAY['notification.dispatch.v1'], ARRAY['default'])`,
    [workerId, `rt-e2e-${workerId}`],
  );

  const scenarios: Scenario[] = [
    {
      name: "DELIVERED",
      script: { outcome: "DELIVERED", providerCode: "smtp.250", providerMessageId: "msg-ok" },
      expectStatus: "DELIVERED",
      expectAttempt: "DELIVERED",
    },
    {
      name: "RETRY",
      script: {
        outcome: "FAILED_RETRYABLE",
        errorCode: "smtp.421",
        errorMessage: "transient",
        retryAfterSeconds: 60,
      },
      expectStatus: "RETRY",
      expectAttempt: "FAILED_RETRYABLE",
    },
    {
      name: "FAILED_PERMANENT",
      script: { outcome: "FAILED_PERMANENT", errorCode: "smtp.550", errorMessage: "bad address" },
      expectStatus: "FAILED",
      expectAttempt: "FAILED_PERMANENT",
    },
    {
      name: "TIMED_OUT",
      script: { outcome: "DELIVERED", delayMs: 5000 },
      expectStatus: "RETRY",
      expectAttempt: "TIMED_OUT",
    },
    {
      name: "CANCELLED",
      script: { outcome: "DELIVERED", delayMs: 5000 },
      expectStatus: "CANCELLED",
      expectAttempt: "CANCELLED",
    },
  ];

  const results = [];
  for (const s of scenarios) results.push(await runScenario(s, workerId));

  // worker row left in place (sandbox_exec lacks DELETE)
  await client.end();

  console.log(JSON.stringify(results, null, 2));
  const allPass = results.every((r) => r.pass);
  console.log(allPass ? "\n✅ ALL PASS" : "\n❌ SOME FAILED");
  process.exit(allPass ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
