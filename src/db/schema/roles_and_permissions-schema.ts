import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Permission } from "../../shared/constants/permissions.constants.js";

export const rolesAndPermissions = pgTable("roles_and_permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  permissions: jsonb("permissions").$type<Record<Permission, boolean>>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
});
