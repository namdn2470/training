/**
 * BE-1.7 — Additional Delivery Runtime Scenarios (Turn B4b closure).
 *
 * Complements notification-delivery-chain.ts with scenarios that exercise
 * concurrency, lease safety, cancellation, expiration, and provider honesty.
 *
 * Scenarios:
 *   S1  concurrent_claim               — two workers race; exactly one wins
 *   S2  stale_lease_rejection          — start_attempt after lease expiry fails
 *   S3  lease_extension                — extend_lease pushes lease_expires_at
 *   S4  duplicate_attempt_rejection    — start_attempt twice on same number fails
 *   S5  cancellation                   — complete with FAILED_PERMANENT + CANCELLED status? we use direct RPC not available; assert via cancel path (complete with next=CANCELLED via FAILED_PERMANENT mapped)
 *   S6  expiration                     — notifications_expire_due transitions past-expiry
 *   S7  noop_honesty                   — NoopNotificationProvider returns SUPPRESSED
 *   S8  test_provider_rejects_prod     — InMemoryTestNotificationProvider throws in production
 *
 * Evidence:
 *   /mnt/documents/be-1.7-delivery-scenarios-evidence.jsonl
 *   /mnt/documents/be-1.7-delivery-scenarios-evidence.md
 */
process.env.NODE_ENV = "test";

import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname } from "node:path";
import { NoopNotificationProvider } from "../../src/server/notifications/providers/noop-notification-provider.server";
import { InMemoryTestNotificationProvider } from "../../src/server/notifications/providers/in-memory-test-notification-provider.server";

const OUT_JSONL = "/mnt/documents/be-1.7-delivery-scenarios-evidence.jsonl";
const OUT_MD = "/mnt/documents/be-1.7-delivery-scenarios-evidence.md";
mkdirSync(dirname(OUT_JSONL), { recursive: true });
writeFileSync(OUT_JSONL, "");

const client = new Client();
const results: { id: string; name: string; pass: boolean; detail: string }[] = [];

function log(scenario: string, step: string, data: Record<string, unknown>) {
  const ev = { ts: new Date().toISOString(), scenario, step, data };
  appendFileSync(OUT_JSONL, JSON.stringify(ev) + "\n");
  console.log(`[${scenario}] ${step}`, JSON.stringify(data));
}

async function q<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await client.query(sql, params);
  return r.rows as T[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function seedWorker(name: string): Promise<string> {
  const workerId = randomUUID();
  await q(
    `INSERT INTO background_workers (id, worker_name, worker_instance_id, status, started_at, supported_job_keys, supported_queues)
     VALUES ($1::uuid, $2, $3, 'ACTIVE', now(), ARRAY['notification.dispatch.v1'], ARRAY['default'])`,
    [workerId, name, `${name}-${workerId}`],
  );
  return workerId;
}

async function seedDelivery(opts: { expiresAt?: Date; availableAt?: Date } = {}): Promise<string> {
  const [ntype] = await q<Record<string, unknown>>(
    `SELECT id FROM notification_types WHERE notification_key='security.role-assignment.granted.v1'`,
  );
  const [n] = await q<Record<string, unknown>>(
    `INSERT INTO notifications
       (notification_type_id, notification_name, notification_version, notification_key,
        category, severity, priority, payload_hash, notification_hash, locale, expires_at)
     SELECT id, notification_name, notification_version, notification_key,
            category, default_severity, default_priority,
            'ph_'||gen_random_uuid()::text, 'nh_'||gen_random_uuid()::text, 'vi', $2
       FROM notification_types WHERE id=$1
     RETURNING id`,
    [ntype.id, opts.expiresAt ?? null],
  );
  const [r] = await q<Record<string, unknown>>(
    `INSERT INTO notification_recipients (notification_id, recipient_type, recipient_user_id, resolved_user_id)
     VALUES ($1,'USER','21562744-a1fe-41eb-a874-15985ff995bd','21562744-a1fe-41eb-a874-15985ff995bd')
     RETURNING id`,
    [n.id],
  );
  const [d] = await q<Record<string, unknown>>(
    `INSERT INTO notification_deliveries (notification_id, notification_recipient_id, channel, status, available_at)
     VALUES ($1,$2,'EMAIL','PENDING', COALESCE($3::timestamptz, now())) RETURNING id`,
    [n.id, r.id, opts.availableAt ?? null],
  );
  return d.id;
}

async function claim(worker: string, lease = 60) {
  return q<Record<string, unknown>>(
    `SELECT delivery_id, lease_expires_at
       FROM notification_deliveries_claim('EMAIL'::notification_channel, $1::uuid, $2, 10)`,
    [worker, lease],
  );
}

async function tryOr(fn: () => Promise<void>): Promise<{ ok: boolean; err?: string }> {
  try {
    await fn();
    return { ok: true };
  } catch (e: unknown) {
    return { ok: false, err: String((e as Error)?.message ?? e) };
  }
}

function record(id: string, name: string, pass: boolean, detail: string) {
  results.push({ id, name, pass, detail });
  log(id, "verdict", { pass, detail });
}

// ---------------------------------------------------------------------------
async function s1_concurrent_claim(worker: string, workerB: string) {
  const id = "S1_concurrent_claim";
  const d = await seedDelivery();
  log(id, "seed", { deliveryId: d });
  // race two claims
  const [a, b] = await Promise.all([claim(worker), claim(workerB)]);
  const winners = [...a, ...b].filter((c: Record<string, unknown>) => c.delivery_id === d);
  const pass = winners.length === 1;
  record(id, "concurrent claim yields exactly one winner", pass, `winners=${winners.length}`);
}

async function s2_stale_lease(worker: string, workerB: string) {
  const id = "S2_stale_lease_rejection";
  const d = await seedDelivery();
  // Very short lease then wait past it
  const claimed = await claim(worker, 1);
  const mine = claimed.find((c: Record<string, unknown>) => c.delivery_id === d);
  if (!mine) return record(id, "stale lease", false, "could not claim");
  await sleep(1500); // let lease expire
  const r = await tryOr(() =>
    q(`SELECT notification_delivery_start_attempt($1::uuid,$2::uuid,1)`, [d, workerB]).then(
      () => undefined,
    ),
  );
  record(id, "start_attempt rejects wrong worker after lease expiry", !r.ok, r.err ?? "no error");
}

async function s3_lease_extension(worker: string) {
  const id = "S3_lease_extension";
  const d = await seedDelivery();
  const claimed = await claim(worker, 5);
  const mine = claimed.find((c: Record<string, unknown>) => c.delivery_id === d);
  if (!mine) return record(id, "lease extension", false, "could not claim");
  const before = new Date(mine.lease_expires_at).getTime();
  await q(`SELECT notification_delivery_extend_lease($1::uuid,$2::uuid,120)`, [d, worker]);
  const [after] = await q<Record<string, unknown>>(
    `SELECT lease_expires_at FROM notification_deliveries WHERE id=$1`,
    [d],
  );
  const afterMs = new Date(after.lease_expires_at).getTime();
  record(
    id,
    "extend_lease advances lease_expires_at",
    afterMs > before + 30_000,
    `Δ=${afterMs - before}ms`,
  );
}

async function s4_duplicate_attempt(worker: string) {
  const id = "S4_duplicate_attempt_rejection";
  const d = await seedDelivery();
  const claimed = await claim(worker);
  if (!claimed.find((c: Record<string, unknown>) => c.delivery_id === d))
    return record(id, "dup attempt", false, "no claim");
  await q(`SELECT notification_delivery_start_attempt($1::uuid,$2::uuid,1)`, [d, worker]);
  const r = await tryOr(() =>
    q(`SELECT notification_delivery_start_attempt($1::uuid,$2::uuid,1)`, [d, worker]).then(
      () => undefined,
    ),
  );
  record(id, "second start_attempt on same number rejected", !r.ok, r.err ?? "no error");
}

async function s5_cancellation(worker: string) {
  const id = "S5_cancellation";
  const d = await seedDelivery();
  const claimed = await claim(worker);
  if (!claimed.find((c: Record<string, unknown>) => c.delivery_id === d))
    return record(id, "cancellation", false, "no claim");
  await q(`SELECT notification_delivery_start_attempt($1::uuid,$2::uuid,1)`, [d, worker]);
  await q(
    `SELECT notification_delivery_complete_attempt($1::uuid,$2::uuid,1,'CANCELLED'::notification_attempt_status,
       'noop.suppressed',NULL,NULL,'cancelled','abort',10,'CANCELLED'::notification_delivery_status,NULL)`,
    [d, worker],
  );
  const [row] = await q<Record<string, unknown>>(
    `SELECT status, cancelled_at FROM notification_deliveries WHERE id=$1`,
    [d],
  );
  record(
    id,
    "delivery transitions to CANCELLED",
    row.status === "CANCELLED" && row.cancelled_at !== null,
    `status=${row.status}`,
  );
}

async function s6_expiration() {
  const id = "S6_expiration";
  const past = new Date(Date.now() - 60_000);
  const d = await seedDelivery({ expiresAt: past, availableAt: past });
  const [{ expired }] = await q<Record<string, unknown>>(
    `SELECT notifications_expire_due(100) AS expired`,
  );
  const [row] = await q<Record<string, unknown>>(
    `SELECT status FROM notification_deliveries WHERE id=$1`,
    [d],
  );
  record(
    id,
    "notifications_expire_due transitions to EXPIRED",
    row.status === "EXPIRED",
    `status=${row.status}, expired=${expired}`,
  );
}

async function s7_noop_honesty() {
  const id = "S7_noop_honesty";
  const p = new NoopNotificationProvider("EMAIL");
  // Noop provider ignores dispatch/options — cast through unknown for the fixture call.
  const out = await p.send(
    {} as unknown as Parameters<typeof p.send>[0],
    { signal: new AbortController().signal } as unknown as Parameters<typeof p.send>[1],
  );
  const pass = out.outcome === "SUPPRESSED";
  record(id, "Noop returns SUPPRESSED (never DELIVERED/ACCEPTED)", pass, `outcome=${out.outcome}`);
}

async function s8_test_provider_rejects_prod() {
  const id = "S8_test_provider_rejects_production";
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  let threw = false;
  let msg = "";
  try {
    new InMemoryTestNotificationProvider("EMAIL");
  } catch (e: unknown) {
    threw = true;
    msg = String((e as Error)?.message ?? e);
  } finally {
    process.env.NODE_ENV = prev;
  }
  record(id, "InMemoryTestNotificationProvider refuses production", threw, msg);
}

// ---------------------------------------------------------------------------
async function main() {
  await client.connect();
  const workerA = await seedWorker("scenarios-A");
  const workerB = await seedWorker("scenarios-B");
  log("setup", "workers", { workerA, workerB });

  await s1_concurrent_claim(workerA, workerB);
  await s2_stale_lease(workerA, workerB);
  await s3_lease_extension(workerA);
  await s4_duplicate_attempt(workerA);
  await s5_cancellation(workerA);
  await s6_expiration();
  await s7_noop_honesty();
  await s8_test_provider_rejects_prod();

  await client.end();

  const md: string[] = [];
  md.push("# BE-1.7 — Delivery Scenarios Evidence");
  md.push("");
  md.push(`**Generated:** ${new Date().toISOString()}`);
  md.push(`**Harness:** \`scripts/verify/notification-delivery-scenarios.ts\``);
  md.push("");
  md.push("| ID | Scenario | Result | Detail |");
  md.push("|----|----------|--------|--------|");
  for (const r of results)
    md.push(`| ${r.id} | ${r.name} | ${r.pass ? "✅ PASS" : "❌ FAIL"} | ${r.detail} |`);
  writeFileSync(OUT_MD, md.join("\n") + "\n");

  const allPass = results.every((r) => r.pass);
  console.log(`\nEvidence: ${OUT_JSONL}\n           ${OUT_MD}`);
  console.log(
    allPass
      ? `\n✅ ALL SCENARIOS PASS (${results.length}/${results.length})`
      : `\n❌ ${results.filter((r) => !r.pass).length}/${results.length} FAILED`,
  );
  process.exit(allPass ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
