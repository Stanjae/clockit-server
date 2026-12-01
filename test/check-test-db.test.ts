import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function checkDatabaseUrl(databaseUrl: string) {
  return spawnSync(process.execPath, ["--import", "tsx", "scripts/check-test-db.ts"], {
    encoding: "utf8",
    env: {
      ...process.env,
      NODE_ENV: "test",
      DATABASE_URL: databaseUrl,
      WEB_ORIGIN: "http://localhost:5173",
      BETTER_AUTH_SECRET: "test-only-secret-at-least-32-characters",
      BETTER_AUTH_URL: "http://localhost:4000",
    },
  });
}

describe("test database guard", () => {
  it("accepts a local test database", () => {
    expect(checkDatabaseUrl("postgresql://localhost:5432/clockit_test").status).toBe(0);
  });

  it.each([
    "postgresql://localhost:5432/clockit",
    "postgresql://remote.example/clockit_test",
    "postgresql://localhost/clockit_test?host=remote.example",
  ])("rejects unsafe database URL %s", (databaseUrl) => {
    expect(checkDatabaseUrl(databaseUrl).status).toBe(1);
  });
});
