import { drizzle } from "drizzle-orm/node-postgres";
import { afterAll, expect, it } from "vitest";
import "../scripts/check-test-db.js";
import { pool } from "../src/db/index.js";
import { seedRoles } from "../src/db/seed/roles_and_permissions.js";
import { rolesAndPermissions } from "../src/db/schema/roles_and_permissions-schema.js";
import { PERMISSIONS } from "../src/shared/constants/permissions.constants.js";

afterAll(async () => {
  await pool.end();
});

it("creates roles and resets their permissions without changing their IDs", async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TEMP TABLE roles_and_permissions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        slug text NOT NULL UNIQUE,
        permissions jsonb NOT NULL,
        created_at timestamp NOT NULL DEFAULT now(),
        updated_at timestamp NOT NULL DEFAULT now()
      ) ON COMMIT DROP
    `);
    const database = drizzle(client);

    await seedRoles(database);
    const initial = await database.select().from(rolesAndPermissions);
    const owner = initial.find((role) => role.slug === "owner");
    const employee = initial.find((role) => role.slug === "employee");
    expect(initial).toHaveLength(2);
    expect(owner).toBeDefined();
    expect(employee).toBeDefined();
    for (const permission of PERMISSIONS) {
      expect(owner?.permissions[permission]).toBe(true);
    }
    expect(employee?.permissions["attendance:clock_in_out"]).toBe(true);
    expect(employee?.permissions["organization:manage"]).toBe(false);

    await client.query(
      "UPDATE roles_and_permissions SET name = $1, permissions = $2 WHERE slug = $3",
      ["Modified", JSON.stringify({ "organization:manage": true }), "employee"],
    );
    await seedRoles(database);

    const updated = await database.select().from(rolesAndPermissions);
    expect(updated).toHaveLength(2);
    expect(updated.find((role) => role.slug === "owner")?.id).toBe(owner?.id);
    expect(updated.find((role) => role.slug === "employee")).toMatchObject({
      id: employee?.id,
      name: "Employee",
      permissions: employee?.permissions,
    });
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
});
