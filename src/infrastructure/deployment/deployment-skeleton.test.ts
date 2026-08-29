import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";

const ROOT = resolve(process.cwd());
const read = (p: string) => readFileSync(resolve(ROOT, p), "utf8");

function bashUsable(): boolean {
  const r = spawnSync("bash", ["-c", "echo ok"], { encoding: "utf8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (r.error) return false;
  if (r.status !== 0) return false;
  if (/execvpe\(\/bin\/bash\)|No such file or directory/i.test(out)) return false;
  return /\bok\b/.test(out);
}

const BASH = bashUsable();

describe("BE-0.3 deployment skeleton — structural checks", () => {
  it("check-deployment-skeleton.mjs exits 0", () => {
    const res = spawnSync(
      process.execPath,
      [resolve(ROOT, "scripts/architecture/check-deployment-skeleton.mjs")],
      { encoding: "utf8" },
    );
    if (res.status !== 0) {
      throw new Error(`stdout:\n${res.stdout}\nstderr:\n${res.stderr}`);
    }
    expect(res.status).toBe(0);
  });

  it("env.example uses CHANGE_ME for passwords and omits service-role variable", () => {
    const env = read("deploy/docker/env.example");
    expect(/^POSTGRES_PASSWORD=CHANGE_ME$/m.test(env)).toBe(true);
    expect(/^MINIO_ROOT_PASSWORD=CHANGE_ME$/m.test(env)).toBe(true);
    const nonComment = env
      .split("\n")
      .filter((l) => !/^\s*#/.test(l))
      .join("\n");
    expect(/^\s*[A-Z0-9_]*SERVICE_ROLE[A-Z0-9_]*\s*=/m.test(nonComment)).toBe(false);
  });

  it("compose declares required services, networks, volumes and healthchecks", () => {
    const c = read("deploy/docker/docker-compose.yml");
    for (const s of ["reverse-proxy", "frontend", "postgres", "minio", "minio-init"]) {
      expect(new RegExp(`^ {2}${s}:`, "m").test(c)).toBe(true);
    }
    expect(/^ {2}edge:/m.test(c)).toBe(true);
    expect(/^ {2}backend:/m.test(c)).toBe(true);
    expect(/^ {2}postgres-data:/m.test(c)).toBe(true);
    expect(/^ {2}minio-data:/m.test(c)).toBe(true);
    expect(/privileged:\s*true/.test(c)).toBe(false);
    expect(/network_mode:\s*host/.test(c)).toBe(false);
    expect(/\/var\/run\/docker\.sock/.test(c)).toBe(false);
    expect(/image:\s*\S+:latest\b/.test(c)).toBe(false);
  });

  it("Dockerfile.frontend runs as non-root and pins Node version", () => {
    const d = read("deploy/docker/Dockerfile.frontend");
    expect(/^USER\s+node/m.test(d)).toBe(true);
    expect(/FROM node:\d+\.\d+/.test(d)).toBe(true);
    expect(/:latest/.test(d)).toBe(false);
    const nonComment = d
      .split("\n")
      .filter((l) => !/^\s*#/.test(l))
      .join("\n");
    expect(/\b(ARG|ENV)\b[^\n]*SERVICE_ROLE/.test(nonComment)).toBe(false);
    expect(/^HEALTHCHECK/m.test(d)).toBe(true);
  });

  it("required deployment docs exist", () => {
    for (const p of [
      "docs/deployment/local-onprem-installation.md",
      "docs/deployment/environment-reference.md",
      "docs/deployment/upgrade-and-rollback.md",
      "docs/deployment/smoke-test-runbook.md",
      "docs/deployment/deployment-limitations.md",
      "docs/operations/container-operations.md",
      "docs/operations/troubleshooting.md",
    ]) {
      expect(existsSync(resolve(ROOT, p)), `missing ${p}`).toBe(true);
    }
  });
});

describe.skipIf(!BASH)("BE-0.3 env validation script — behavior", () => {
  const script = resolve(ROOT, "deploy/docker/scripts/validate-env.sh");

  const run = (contents: string) => {
    const dir = mkdtempSync(join(tmpdir(), "be03-env-"));
    const f = join(dir, ".env");
    writeFileSync(f, contents);
    return spawnSync("bash", [script, f], { encoding: "utf8" });
  };

  const validEnv = `APP_ENV=development
APP_HOST=localhost
APP_PORT=8080
APP_BASE_URL=http://localhost:8080
TZ=Asia/Ho_Chi_Minh
FRONTEND_INTERNAL_PORT=3000
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_DB=hospital_training
POSTGRES_USER=hospital_app
POSTGRES_PASSWORD=Str0ng-Pg-Password!
MINIO_ENDPOINT=http://minio:9000
MINIO_ROOT_USER=hospital_minio
MINIO_ROOT_PASSWORD=Str0ng-Minio-Password!
MINIO_BUCKET=hospital-training
STORAGE_PROVIDER=minio
VITE_APP_ENV=development
VITE_APP_URL=http://localhost:8080
VITE_DATA_ADAPTER=mock
`;

  it("accepts a valid development env", () => {
    const r = run(validEnv);
    expect(r.status).toBe(0);
  });

  it("rejects CHANGE_ME", () => {
    const r = run(validEnv.replace("Str0ng-Pg-Password!", "CHANGE_ME"));
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/CHANGE_ME/);
  });

  it("rejects short password", () => {
    const r = run(validEnv.replace("Str0ng-Pg-Password!", "short"));
    expect(r.status).not.toBe(0);
  });

  it("rejects mock adapter in production", () => {
    const prod = validEnv
      .replace("APP_ENV=development", "APP_ENV=production")
      .replace("VITE_APP_ENV=development", "VITE_APP_ENV=production")
      .replace("APP_BASE_URL=http://localhost:8080", "APP_BASE_URL=https://app.example.hospital")
      .replace("VITE_APP_URL=http://localhost:8080", "VITE_APP_URL=https://app.example.hospital");
    const r = run(prod); // still VITE_DATA_ADAPTER=mock
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/mock/i);
  });

  it("rejects invalid port", () => {
    const r = run(validEnv.replace("APP_PORT=8080", "APP_PORT=not-a-port"));
    expect(r.status).not.toBe(0);
  });

  it("rejects invalid URL", () => {
    const r = run(validEnv.replace("APP_BASE_URL=http://localhost:8080", "APP_BASE_URL=notaurl"));
    expect(r.status).not.toBe(0);
  });

  it("rejects VITE_*SERVICE_ROLE* variables", () => {
    const r = run(validEnv + "VITE_SUPABASE_SERVICE_ROLE_KEY=xxxx\n");
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/service-role/i);
  });

  it("rejects missing required variable", () => {
    const r = run(validEnv.replace(/^POSTGRES_DB=.*\n/m, ""));
    expect(r.status).not.toBe(0);
  });

  it("rejects weak default password", () => {
    const r = run(validEnv.replace("Str0ng-Minio-Password!", "minioadmin"));
    expect(r.status).not.toBe(0);
  });
});
