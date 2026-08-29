/**
 * BE-1.5 Event Consumer Lifecycle — runtime verification.
 *
 * Exercises against real Postgres:
 *  1. Seed bindings start INACTIVE_PENDING_CONSUMER (is_active=false).
 *  2. `notification_event_binding_activate` rejects unregistered event keys.
 *  3. Activation flips is_active from false → true and is idempotent.
 *  4. Enqueue a real integration event → `notification_event_consumer_tick`
 *     claims, matches against the active binding, records in
 *     `integration_consumer_inbox`, and completes the outbox event.
 *  5. Deactivate → next tick records a SKIPPED inbox row (no match).
 */
process.env.NODE_ENV = "test";
import { Client } from "pg";
import { randomUUID } from "node:crypto";

const client = new Client();

async function q<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await client.query(sql, params);
  return r.rows as T[];
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error("ASSERTION FAILED: " + msg);
}

async function main() {
  await client.connect();
  const workerId = `verify-consumer-${randomUUID().slice(0, 8)}`;
  const eventKey = "rbac.role.granted.v1";
  const notificationKey = "security.role-assignment.granted.v1";
  const bindingKey = "default";
  const results: Array<{ scenario: string; status: string; note: string }> = [];

  // Reset binding to inactive for a clean baseline (via governed RPC).
  await q(`SELECT public.notification_event_binding_deactivate($1,$2,$3)`, [
    eventKey,
    notificationKey,
    bindingKey,
  ]);

  // Scenario 1 — baseline INACTIVE_PENDING_CONSUMER
  const baseline = await q<{ is_active: boolean }>(
    `SELECT is_active FROM public.notification_event_bindings
      WHERE event_key=$1 AND notification_key=$2 AND binding_key=$3`,
    [eventKey, notificationKey, bindingKey],
  );
  assert(baseline[0]?.is_active === false, "baseline binding must be inactive");
  results.push({
    scenario: "S1 baseline INACTIVE_PENDING_CONSUMER",
    status: "PASS",
    note: "is_active=false",
  });

  // Scenario 2 — activate rejects unregistered event_key (governance)
  let rejected = false;
  try {
    await q(`SELECT public.notification_event_binding_activate($1,$2,$3)`, [
      "ghost.event.v999",
      notificationKey,
      bindingKey,
    ]);
  } catch (e: unknown) {
    rejected = /NOT_FOUND|event_type_not_registered_or_inactive/.test(String((e as Error).message));
  }
  assert(rejected, "activate must reject unknown event_key");
  results.push({
    scenario: "S2 governance guard rejects unknown event_key",
    status: "PASS",
    note: "",
  });

  // Scenario 3 — activate transition INACTIVE_PENDING_CONSUMER → ACTIVE, idempotent
  const act1 = await q<{ notification_event_binding_activate: unknown }>(
    `SELECT public.notification_event_binding_activate($1,$2,$3) AS notification_event_binding_activate`,
    [eventKey, notificationKey, bindingKey],
  );
  assert(
    act1[0].notification_event_binding_activate.changed === true,
    "first activate must be changed=true",
  );
  assert(act1[0].notification_event_binding_activate.isActive === true, "isActive must be true");

  const act2 = await q<{ notification_event_binding_activate: unknown }>(
    `SELECT public.notification_event_binding_activate($1,$2,$3) AS notification_event_binding_activate`,
    [eventKey, notificationKey, bindingKey],
  );
  assert(
    act2[0].notification_event_binding_activate.changed === false,
    "second activate must be idempotent",
  );
  results.push({ scenario: "S3 activate + idempotent re-activate", status: "PASS", note: "" });

  // Scenario 4 — end-to-end: enqueue event → consumer claims, matches, completes
  const aggregateId = randomUUID();
  const evtId = await q<{ enqueue_integration_event: string }>(
    `SELECT public.enqueue_integration_event(
       $1,$2,$3,$4,NULL,NULL,NULL,
       $5::jsonb,'{}'::jsonb,NULL,NULL,NULL,'NORMAL'::public.integration_event_priority,10,NULL
     ) AS enqueue_integration_event`,
    [
      "rbac.role.granted",
      1,
      "user_role_assignment",
      aggregateId,
      JSON.stringify({ userId: aggregateId, role: "VIEWER" }),
    ],
  );
  const eventId = evtId[0].enqueue_integration_event;

  const tick1 = await q<{ notification_event_consumer_tick: unknown }>(
    `SELECT public.notification_event_consumer_tick($1, 10, 60) AS notification_event_consumer_tick`,
    [workerId],
  );
  const tally1 = tick1[0].notification_event_consumer_tick;
  assert(tally1.claimed >= 1, "must claim at least one event");
  assert(tally1.matched >= 1, "must match at least one binding");

  const inbox = await q<{ consumer_code: string; status: string; metadata: unknown }>(
    `SELECT consumer_code, status, metadata FROM public.integration_consumer_inbox WHERE event_id=$1`,
    [eventId],
  );
  assert(
    inbox[0]?.status === "PROCESSED",
    `consumer inbox status must be PROCESSED, was ${inbox[0]?.status}`,
  );
  assert(
    Number(inbox[0].metadata.matchedBindings) >= 1,
    "metadata must reflect matched binding count",
  );

  const outbox = await q<{ status: string }>(
    `SELECT status FROM public.integration_outbox_events WHERE id=$1`,
    [eventId],
  );
  assert(
    outbox[0].status === "SUCCEEDED",
    `outbox event must be SUCCEEDED, was ${outbox[0].status}`,
  );
  results.push({
    scenario: "S4 consumer tick claim+match+complete",
    status: "PASS",
    note: `event=${eventId.slice(0, 8)}…`,
  });

  // Scenario 5 — deactivate → next event goes to SKIPPED
  const deact = await q<{ notification_event_binding_deactivate: unknown }>(
    `SELECT public.notification_event_binding_deactivate($1,$2,$3) AS notification_event_binding_deactivate`,
    [eventKey, notificationKey, bindingKey],
  );
  assert(deact[0].notification_event_binding_deactivate.isActive === false, "must be deactivated");

  const aggregateId2 = randomUUID();
  const evt2 = await q<{ enqueue_integration_event: string }>(
    `SELECT public.enqueue_integration_event(
       'rbac.role.granted',1,'user_role_assignment',$1,NULL,NULL,NULL,
       '{"x":1}'::jsonb,'{}'::jsonb,NULL,NULL,NULL,'NORMAL'::public.integration_event_priority,10,NULL
     ) AS enqueue_integration_event`,
    [aggregateId2],
  );
  const eventId2 = evt2[0].enqueue_integration_event;

  const tick2 = await q<{ notification_event_consumer_tick: unknown }>(
    `SELECT public.notification_event_consumer_tick($1, 10, 60) AS notification_event_consumer_tick`,
    [workerId],
  );
  const tally2 = tick2[0].notification_event_consumer_tick;
  assert(tally2.noMatch >= 1, "must record at least one no-match tick");

  const inbox2 = await q<{ status: string }>(
    `SELECT status FROM public.integration_consumer_inbox WHERE event_id=$1`,
    [eventId2],
  );
  assert(inbox2[0].status === "SKIPPED", `deactivated → inbox SKIPPED, was ${inbox2[0]?.status}`);
  results.push({ scenario: "S5 deactivate → SKIPPED path", status: "PASS", note: "" });

  // Summary RPC (best-effort — permission-gated for non-service roles)
  try {
    const summary = await q<{ notification_event_binding_summary: unknown }>(
      `SELECT public.notification_event_binding_summary() AS notification_event_binding_summary`,
    );
    results.push({
      scenario: "S6 summary RPC callable",
      status: "PASS",
      note: JSON.stringify(summary[0].notification_event_binding_summary),
    });
  } catch (e: unknown) {
    results.push({ scenario: "S6 summary RPC callable", status: "SKIP", note: "permission-gated" });
  }

  console.log("\n=== BE-1.5 Event Consumer Lifecycle Verification ===");
  for (const r of results)
    console.log(`  [${r.status}] ${r.scenario}${r.note ? " — " + r.note : ""}`);
  console.log(`  → ${results.filter((r) => r.status === "PASS").length}/${results.length} PASS\n`);

  await client.end();
}

main().catch(async (e) => {
  console.error("VERIFICATION FAILED:", e);
  try {
    await client.end();
  } catch {
    /* intentionally ignored: shutdown cleanup */
  }
  process.exit(1);
});
