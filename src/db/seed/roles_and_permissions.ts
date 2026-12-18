import { sql } from "drizzle-orm";
import { db } from "../index.js";
import { rolesAndPermissions } from "../schema/roles_and_permissions-schema.js";
import { PERMISSIONS, type Permission } from "../../shared/constants/permissions.constants.js";

const employeePermissions: Record<Permission, boolean> = {
  "organization:view": true,
  "organization:manage": false,
  "employees:view": false,
  "employees:manage": false,
  "attendance:view_own": true,
  "attendance:clock_in_out": true,
  "attendance:view_all": false,
  "attendance:manage": false,
  "profile:view_own": true,
  "profile:update_own": true,
};

const ownerPermissions = { ...employeePermissions };
for (const permission of PERMISSIONS) {
  ownerPermissions[permission] = true;
}

export async function seedRoles(database: Pick<typeof db, "insert"> = db): Promise<void> {
  await database
    .insert(rolesAndPermissions)
    .values([
      { name: "Owner", slug: "owner", permissions: ownerPermissions },
      { name: "Employee", slug: "employee", permissions: employeePermissions },
    ])
    .onConflictDoUpdate({
      target: rolesAndPermissions.slug,
      set: {
        name: sql`excluded.name`,
        permissions: sql`excluded.permissions`,
        updatedAt: sql`now()`,
      },
    });
}