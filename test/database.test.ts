import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { env } from "../src/config/env.js";
import { pool } from "../src/db/index.js";

if (
  env.NODE_ENV !== "test" ||
  new URL(env.DATABASE_URL).pathname !== "/clockit_test"
) {
  throw new Error("Database tests must use clockit_test");
}

afterAll(async () => {
  await pool.end();
});

it("rejects duplicate user emails", async () => {
  const client = await pool.connect();
  const email = `${randomUUID()}@example.test`;

  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO users (name, age, email) VALUES ($1, $2, $3)",
      ["Test User", 25, email],
    );

    await expect(
      client.query("INSERT INTO users (name, age, email) VALUES ($1, $2, $3)", [
        "Another User",
        30,
        email,
      ]),
    ).rejects.toMatchObject({ code: "23505" });
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
});

// DOTENV_CONFIG_PATH=.env.test NODE_ENV=test pnpm test