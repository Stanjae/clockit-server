import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import "../scripts/check-test-db.js";
import { pool } from "../src/db/index.js";

afterAll(async () => {
  await pool.end();
});

it("rejects duplicate user emails", async () => {
  const client = await pool.connect();
  const email = `${randomUUID()}@example.test`;

  try {
    await client.query("BEGIN");
    await client.query(
      'INSERT INTO "user" (id, name, email) VALUES ($1, $2, $3)',
      [randomUUID(), "Test User", email],
    );

    await expect(
      client.query('INSERT INTO "user" (id, name, email) VALUES ($1, $2, $3)', [
        randomUUID(),
        "Another User",
        email,
      ]),
    ).rejects.toMatchObject({ code: "23505" });
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
});