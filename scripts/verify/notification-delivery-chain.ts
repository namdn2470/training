/**
 * BE-1.7 — Delivery Chain Evidence Harness.
 *
 * Walks a single notification delivery through a linear chain of attempts
 * (claim → start → complete → reclaim …) against real PostgreSQL, exercising
 * both terminal outcomes:
 *
 *   Chain A (retry-then-success):
 *     attempt 1 → FAILED_RETRYABLE (next=RETRY, retryAfter=1s)
 *     attempt 2 → DELIVERED        (next=DELIVERED, terminal SUCCESS)
 *
 *   Chain B (retry-then-permanent):
 *     attempt 1 → FAILED_RETRYABLE (next=RETRY, retryAfter=1s)
 *     attempt 2 → FAILED_RETRYABLE (next=RETRY, retryAfter=1s)
 *     attempt 3 → FAILED_PERMANENT (next=FAILED,   terminal FAILURE)
 *
 * Exports evidence to /mnt/documents:
 *   - be-1.7-delivery-chain-evidence.jsonl  (one JSON event per step)
 *   - be-1.7-delivery-chain-evidence.md     (human-readable acceptance report)
 *
 * Usage:
 *   NODE_TLS_REJECT_UNAUTHORIZED=0 PGSSLMODE=no-verify \
 *     bunx tsx scripts/verify/notification-delivery-chain.ts
 */
process.env.NODE_ENV = "test";

import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname } from "node:path";

const OUT_JSONL = "/mnt/documents/be-1.7-delivery-chain-evidence.jsonl";
const OUT_MD = "/mnt/documents/be-1.7-delivery-chain-evidence.md";

mkdirSync(dirname(OUT_JSONL), { recursive: true });
writeFileSync(OUT_JSONL, ""); // truncate

const client = new Client();

type EvidenceEvent = {
  ts: string;
  chain: string;
  step: string;
  data: Record<string, unknown>;
};

function log(ev: Omit<EvidenceEvent, "ts">) {
  const full: EvidenceEvent = { ts: new Date().toISOString(), ...ev };
  appendFileSync(OUT_JSONL, JSON.stringify(full) + "\n");
  console.log(`[${full.chain}] ${full.step}`, JSON.stringify(ev.data));
}

async function q<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await client.query(sql, params);
  return r.rows as T[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Seed a single delivery in PENDING state
// ---------------------------------------------------------------------------
async function seedDelivery(): Promise<{
  notificationId: string;
  recipientId: string;
  deliveryId: string;
}> {
  const [ntype] = await q<Record<string, unknown>>(
    `SELECT id FROM notification_types WHERE notification_key='security.role-assignment.granted.v1'`,
  );
  const [n] = await q<Record<string, unknown>>(
    `INSERT INTO notifications
       (notification_type_id, notification_name, notification_version, notification_key,
        category, severity, priority, payload_hash, notification_hash, locale)
     SELECT id, notification_name, notification_version, notification_key,
            category, default_severity, default_priority,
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
  return { notificationId: n.id, recipientId: r.id, deliveryId: d.id };
}

// ---------------------------------------------------------------------------
// Trusted-RPC wrappers
// ---------------------------------------------------------------------------
async function claim(channel: string, workerId: string) {
  const rows = await q<Record<string, unknown>>(
    `SELECT delivery_id, notification_id, recipient_id, channel, attempt_number, lease_expires_at
       FROM notification_deliveries_claim($1::notification_channel, $2::uuid, 60, 10)`,
    [channel, workerId],
  );
  return rows;
}

async function startAttempt(deliveryId: string, workerId: string, n: number) {
  await q(`SELECT notification_delivery_start_attempt($1::uuid, $2::uuid, $3)`, [
    deliveryId,
    workerId,
    n,
  ]);
}

async function completeAttempt(input: {
  deliveryId: string;
  workerId: string;
  attemptNumber: number;
  status: "DELIVERED" | "FAILED_RETRYABLE" | "FAILED_PERMANENT";
  providerCode: string | null;
  providerMessageId: string | null;
  providerErrorCode: string | null;
  providerErrorMessage: string | null;
  durationMs: number;
  nextStatus: "DELIVERED" | "RETRY" | "FAILED";
  nextRetryAt: string | null;
}) {
  await q(
    `SELECT notification_delivery_complete_attempt(
       $1::uuid, $2::uuid, $3, $4::notification_attempt_status,
       $5, $6, $7, $8, $9, $10,
       $11::notification_delivery_status, $12::timestamptz)`,
    [
      input.deliveryId,
      input.workerId,
      input.attemptNumber,
      input.status,
      input.providerCode,
      input.providerMessageId,
      null,
      input.providerErrorCode,
      input.providerErrorMessage,
      input.durationMs,
      input.nextStatus,
      input.nextRetryAt,
    ],
  );
}

async function snapshot(deliveryId: string) {
  const [d] = await q<Record<string, unknown>>(
    `SELECT status, attempt_count, available_at, claimed_at, sent_at, delivered_at, failed_at,
            last_error_code, last_error_summary
       FROM notification_deliveries WHERE id=$1`,
    [deliveryId],
  );
  const attempts = await q<Record<string, unknown>>(
    `SELECT attempt_number, status, provider_key AS provider_code,
            provider_message_id_hash AS provider_message_id,
            error_code, error_summary AS error_message, duration_ms,
            started_at, finished_at AS completed_at
       FROM notification_delivery_attempts
      WHERE notification_delivery_id=$1
      ORDER BY attempt_number`,
    [deliveryId],
  );
  return { delivery: d, attempts };
}

// ---------------------------------------------------------------------------
// Chain runner
// ---------------------------------------------------------------------------
type Step = {
  status: "DELIVERED" | "FAILED_RETRYABLE" | "FAILED_PERMANENT";
  nextStatus: "DELIVERED" | "RETRY" | "FAILED";
  providerCode: string | null;
  providerMessageId?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  retryAfterSeconds?: number;
};

async function runChain(
  chainName: string,
  workerId: string,
  steps: Step[],
  expectedTerminal: string,
) {
  const { deliveryId, notificationId, recipientId } = await seedDelivery();
  log({
    chain: chainName,
    step: "seed",
    data: { deliveryId, notificationId, recipientId, initialStatus: "PENDING" },
  });

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const attemptNumber = i + 1;

    // 1. Claim (poll until visible — respects available_at from previous retry)
    let claims: unknown[] = [];
    for (let tries = 0; tries < 10; tries++) {
      claims = await claim("EMAIL", workerId);
      const mine = claims.find((c) => c.delivery_id === deliveryId);
      if (mine) {
        claims = [mine];
        break;
      }
      await sleep(500);
    }
    if (claims.length === 0)
      throw new Error(`chain ${chainName}: could not claim delivery on attempt ${attemptNumber}`);
    log({
      chain: chainName,
      step: `attempt_${attemptNumber}.claim`,
      data: { deliveryId, attemptNumber, leaseExpiresAt: claims[0].lease_expires_at },
    });

    // 2. Start
    await startAttempt(deliveryId, workerId, attemptNumber);
    log({ chain: chainName, step: `attempt_${attemptNumber}.start`, data: { attemptNumber } });

    // 3. Simulate provider work
    const durationMs = 25 + Math.floor(Math.random() * 25);
    await sleep(durationMs);

    // 4. Complete
    const nextRetryAt =
      step.nextStatus === "RETRY"
        ? new Date(Date.now() + (step.retryAfterSeconds ?? 1) * 1000).toISOString()
        : null;

    await completeAttempt({
      deliveryId,
      workerId,
      attemptNumber,
      status: step.status,
      providerCode: step.providerCode,
      providerMessageId: step.providerMessageId ?? null,
      providerErrorCode: step.errorCode ?? null,
      providerErrorMessage: step.errorMessage ?? null,
      durationMs,
      nextStatus: step.nextStatus,
      nextRetryAt,
    });

    const snap = await snapshot(deliveryId);
    log({
      chain: chainName,
      step: `attempt_${attemptNumber}.complete`,
      data: {
        attemptNumber,
        attemptStatus: step.status,
        deliveryStatus: snap.delivery.status,
        nextRetryAt,
        durationMs,
        errorCode: step.errorCode ?? null,
      },
    });

    if (step.nextStatus === "RETRY") {
      // Wait past available_at so next claim() sees the row
      await sleep((step.retryAfterSeconds ?? 1) * 1000 + 250);
    }
  }

  const final = await snapshot(deliveryId);
  const pass = final.delivery.status === expectedTerminal;
  log({
    chain: chainName,
    step: "terminal",
    data: {
      deliveryId,
      expected: expectedTerminal,
      actual: final.delivery.status,
      attemptCount: final.delivery.attempt_count,
      pass,
      attempts: final.attempts.map((a: Record<string, unknown>) => ({
        n: a.attempt_number,
        status: a.status,
        provider: a.provider_code,
        errorCode: a.error_code,
        ms: a.duration_ms,
      })),
    },
  });

  return {
    chain: chainName,
    deliveryId,
    expected: expectedTerminal,
    actual: final.delivery.status,
    pass,
    final,
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  await client.connect();

  const workerId = randomUUID();
  await q(
    `INSERT INTO background_workers (id, worker_name, worker_instance_id, status, started_at, supported_job_keys, supported_queues)
     VALUES ($1::uuid, 'delivery-chain-harness', $2, 'ACTIVE', now(), ARRAY['notification.dispatch.v1'], ARRAY['default'])`,
    [workerId, `chain-harness-${workerId}`],
  );
  log({ chain: "setup", step: "worker.register", data: { workerId } });

  const chainA = await runChain(
    "A_retry_then_success",
    workerId,
    [
      {
        status: "FAILED_RETRYABLE",
        nextStatus: "RETRY",
        providerCode: "smtp.421",
        errorCode: "smtp.421",
        errorMessage: "transient greylist",
        retryAfterSeconds: 1,
      },
      {
        status: "DELIVERED",
        nextStatus: "DELIVERED",
        providerCode: "smtp.250",
        providerMessageId: "msg-ok-A",
      },
    ],
    "DELIVERED",
  );

  const chainB = await runChain(
    "B_retry_retry_permanent",
    workerId,
    [
      {
        status: "FAILED_RETRYABLE",
        nextStatus: "RETRY",
        providerCode: "smtp.421",
        errorCode: "smtp.421",
        errorMessage: "transient timeout",
        retryAfterSeconds: 1,
      },
      {
        status: "FAILED_RETRYABLE",
        nextStatus: "RETRY",
        providerCode: "smtp.451",
        errorCode: "smtp.451",
        errorMessage: "transient throttle",
        retryAfterSeconds: 1,
      },
      {
        status: "FAILED_PERMANENT",
        nextStatus: "FAILED",
        providerCode: "smtp.550",
        errorCode: "smtp.550",
        errorMessage: "mailbox not found",
      },
    ],
    "FAILED",
  );

  await client.end();

  // ---------------- Markdown report ----------------
  const md = renderMarkdown([chainA, chainB]);
  writeFileSync(OUT_MD, md);

  const allPass = [chainA, chainB].every((r) => r.pass);
  console.log(`\nEvidence written:\n  ${OUT_JSONL}\n  ${OUT_MD}`);
  console.log(allPass ? "\n✅ ALL CHAINS PASS" : "\n❌ SOME CHAINS FAILED");
  process.exit(allPass ? 0 : 1);
}

function renderMarkdown(results: unknown[]): string {
  const lines: string[] = [];
  lines.push(`# BE-1.7 — Delivery Chain Evidence`);
  lines.push("");
  lines.push(`**Generated:** ${new Date().toISOString()}`);
  lines.push(`**Harness:** \`scripts/verify/notification-delivery-chain.ts\``);
  lines.push(`**Backend:** live PostgreSQL, trusted \`notification_delivery_*\` RPCs`);
  lines.push("");
  lines.push(`## Summary`);
  lines.push("");
  lines.push("| Chain | Expected terminal | Actual terminal | Attempts | Result |");
  lines.push("|-------|-------------------|-----------------|----------|--------|");
  for (const r of results) {
    lines.push(
      `| \`${r.chain}\` | ${r.expected} | ${r.actual} | ${r.final.attempts.length} | ${r.pass ? "✅ PASS" : "❌ FAIL"} |`,
    );
  }
  lines.push("");
  for (const r of results) {
    lines.push(`## Chain: \`${r.chain}\``);
    lines.push("");
    lines.push(`- Delivery ID: \`${r.deliveryId}\``);
    lines.push(`- Final status: **${r.actual}** (expected **${r.expected}**)`);
    lines.push(`- Total attempts: ${r.final.attempts.length}`);
    lines.push("");
    lines.push(
      "| # | Attempt status | Provider code | Error code | Duration (ms) | Started | Completed |",
    );
    lines.push(
      "|---|----------------|---------------|------------|---------------|---------|-----------|",
    );
    for (const a of r.final.attempts) {
      lines.push(
        `| ${a.attempt_number} | ${a.status} | ${a.provider_code ?? "—"} | ${a.error_code ?? "—"} | ${a.duration_ms ?? "—"} | ${a.started_at?.toISOString?.() ?? a.started_at ?? "—"} | ${a.completed_at?.toISOString?.() ?? a.completed_at ?? "—"} |`,
      );
    }
    lines.push("");
  }
  lines.push(`## Evidence log`);
  lines.push("");
  lines.push(`Full per-step JSONL trace: \`${OUT_JSONL}\``);
  lines.push("");
  return lines.join("\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
