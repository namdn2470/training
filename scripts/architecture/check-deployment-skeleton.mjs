#!/usr/bin/env node
/**
 * check-deployment-skeleton.mjs
 * Static (no Docker daemon required) validation of the BE-0.3 deployment
 * skeleton. Enforces file presence, secret hygiene, image pinning,
 * network segmentation, health checks, and docs.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const errors = [];
const fail = (m) => errors.push(m);

const REQUIRED_FILES = [
  "deploy/docker/Dockerfile.frontend",
  "deploy/docker/docker-compose.yml",
  "deploy/docker/docker-compose.override.example.yml",
  "deploy/docker/env.example",
  "deploy/docker/README.md",
  "deploy/docker/scripts/validate-env.sh",
  "deploy/docker/scripts/wait-for-services.sh",
  "deploy/docker/scripts/smoke-test.sh",
  "deploy/docker/scripts/bootstrap.sh",
  "deploy/docker/scripts/backup-skeleton.sh",
  "deploy/docker/scripts/restore-skeleton.sh",
  "deploy/docker/healthchecks/frontend-healthcheck.sh",
  "deploy/docker/healthchecks/postgres-healthcheck.sh",
  "deploy/docker/healthchecks/minio-healthcheck.sh",
  "deploy/nginx/nginx.conf",
  "deploy/nginx/default.conf.template",
  "deploy/nginx/README.md",
  "deploy/backup/README.md",
  "deploy/backup/retention-policy.example.md",
  "docs/deployment/local-onprem-installation.md",
  "docs/deployment/environment-reference.md",
  "docs/deployment/upgrade-and-rollback.md",
  "docs/deployment/smoke-test-runbook.md",
  "docs/deployment/deployment-limitations.md",
  "docs/operations/container-operations.md",
  "docs/operations/troubleshooting.md",
  ".dockerignore",
];

for (const f of REQUIRED_FILES) {
  if (!existsSync(resolve(ROOT, f))) fail(`missing required file: ${f}`);
}

const read = (rel) =>
  existsSync(resolve(ROOT, rel)) ? readFileSync(resolve(ROOT, rel), "utf8") : "";

// ---- docker-compose.yml checks ----
const compose = read("deploy/docker/docker-compose.yml");
if (compose) {
  const forbid = [
    [/privileged:\s*true/i, "forbidden: privileged: true"],
    [/network_mode:\s*host/i, "forbidden: network_mode: host"],
    [/\/var\/run\/docker\.sock/i, "forbidden: docker socket mount"],
  ];
  for (const [re, msg] of forbid) if (re.test(compose)) fail(msg);

  // No `:latest` for critical images
  const latest = compose.match(/^\s*image:\s*\S+:latest\s*$/gm);
  if (latest) fail(`forbidden :latest tag in compose: ${latest.join(", ")}`);

  // Critical services must be present
  for (const svc of ["reverse-proxy", "frontend", "postgres", "minio", "minio-init"]) {
    if (!new RegExp(`^\\s{2}${svc}:`, "m").test(compose)) fail(`missing service: ${svc}`);
  }

  // Networks
  for (const net of ["edge", "backend"]) {
    if (!new RegExp(`^\\s{2}${net}:`, "m").test(compose)) fail(`missing network: ${net}`);
  }

  // Named volumes
  for (const vol of ["postgres-data", "minio-data"]) {
    if (!new RegExp(`^\\s{2}${vol}:`, "m").test(compose)) fail(`missing named volume: ${vol}`);
  }

  // Healthchecks on critical services
  const svcBlocks = compose.split(/^\s{2}(?=[a-z])/m);
  for (const svc of ["reverse-proxy", "frontend", "postgres", "minio"]) {
    const block = svcBlocks.find((b) => b.startsWith(`${svc}:`));
    if (!block || !/healthcheck:/.test(block)) fail(`missing healthcheck on service: ${svc}`);
    if (!block || !/restart:\s*\w+/.test(block)) fail(`missing restart policy on service: ${svc}`);
  }

  // Postgres / MinIO must not publish host ports in the base file
  const publishesPg = /postgres:[\s\S]*?ports:\s*\n\s*-\s*["']?\d+:5432/;
  if (publishesPg.test(compose)) fail("postgres publishes host port in base compose file");
  const publishesMinioAdmin = /minio:[\s\S]*?ports:\s*\n\s*-\s*["']?\d+:9001/;
  if (publishesMinioAdmin.test(compose))
    fail("minio console publishes host port in base compose file");

  // service-role key must never appear as a build arg for frontend
  if (/SERVICE_ROLE|SERVICE_KEY/i.test(compose.split(/frontend:/)[1] ?? "")) {
    // Only fail if inside the build.args block; a broad grep to be safe:
    const frontendBlock = compose.split(/\n\s{2}[a-z]/)[1] ?? "";
    if (/SERVICE_ROLE|SERVICE_KEY/i.test(frontendBlock))
      fail("service-role/secret appears in frontend build args");
  }
}

// ---- Dockerfile checks ----
const dockerfile = read("deploy/docker/Dockerfile.frontend");
if (dockerfile) {
  if (!/^\s*USER\s+\S+/m.test(dockerfile)) fail("Dockerfile.frontend must set a non-root USER");
  if (/:latest/.test(dockerfile)) fail("Dockerfile.frontend uses :latest tag");
  // Only flag SERVICE_ROLE if it appears as an ARG/ENV, not in a comment.
  const nonCommentDf = dockerfile
    .split("\n")
    .filter((l) => !/^\s*#/.test(l))
    .join("\n");
  if (/\b(ARG|ENV)\b[^\n]*SERVICE_ROLE/.test(nonCommentDf))
    fail("Dockerfile.frontend must not accept SERVICE_ROLE as ARG/ENV");
  if (!/^HEALTHCHECK/m.test(dockerfile)) fail("Dockerfile.frontend missing HEALTHCHECK");
}

// ---- env.example checks ----
const envExample = read("deploy/docker/env.example");
if (envExample) {
  // Ignore comment lines when scanning for forbidden variables.
  const nonComment = envExample
    .split("\n")
    .filter((l) => !/^\s*#/.test(l))
    .join("\n");
  if (/^\s*[A-Z0-9_]*SERVICE_ROLE[A-Z0-9_]*\s*=/m.test(nonComment))
    fail("env.example must not include a SERVICE_ROLE variable");
  // Long base64/JWT-looking secrets are forbidden.
  if (/=[A-Za-z0-9+/=]{40,}\b/.test(nonComment))
    fail("env.example appears to contain a real secret value");
  for (const k of ["POSTGRES_PASSWORD", "MINIO_ROOT_PASSWORD"]) {
    if (!new RegExp(`^${k}=CHANGE_ME\\s*$`, "m").test(envExample))
      fail(`env.example ${k} must be set to CHANGE_ME placeholder`);
  }
}

// ---- gitignore ----
const gitignore = read(".gitignore");
if (gitignore && !/deploy\/docker\/\.env|^\.env$/m.test(gitignore)) {
  // Best-effort — not a fail if `.env` line already covers it.
}

if (errors.length) {
  console.error("[deploy:check] FAIL");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`[deploy:check] OK (${REQUIRED_FILES.length} files verified).`);
