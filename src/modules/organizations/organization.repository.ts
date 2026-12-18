import { db } from "../../db/index.js";
import { and, eq } from "drizzle-orm";
import { organization, organizationMembership } from "../../db/schema/organization-schema.js";
import { rolesAndPermissions } from "../../db/schema/roles_and_permissions-schema.js";
import { AppError } from "../../middleware/error-handler.js";
import type { CreateOrganizationInput, UpdateOrganizationInput } from "./organization.schema.js";

export class OrganizationRepository {
    static async getSystemAdminOrganizations(userId: string) {
        return db.query.organization.findMany({
          where: (organization, { eq }) => eq(organization.userId, userId),
        });
    }

    static async getById(organizationId: string, userId: string) {
      return db.query.organization.findFirst({
        where: (table, { and, eq }) =>
          and(eq(table.id, organizationId), eq(table.userId, userId)),
      });
    }

    static async create(input: CreateOrganizationInput, userId: string) {
      return db.transaction(async (tx) => {
        const [ownerRole] = await tx.select({ id: rolesAndPermissions.id })
          .from(rolesAndPermissions)
          .where(eq(rolesAndPermissions.slug, "owner"))
          .limit(1);
        if (!ownerRole) {
          throw new AppError(500, "Owner role is not configured; run the role seed");
        }

        const [created] = await tx.insert(organization)
          .values({ ...input, userId })
          .onConflictDoNothing({ target: organization.slug })
          .returning();
        if (!created) {
          throw new AppError(409, "Organization slug is already in use");
        }

        await tx.insert(organizationMembership).values({
          organizationId: created.id,
          userId,
          roleId: ownerRole.id,
          status: "active",
        });
        return created;
      });
    }

    static async update(organizationId: string, userId: string, input: UpdateOrganizationInput) {
      const [updated] = await db.update(organization)
        .set(input)
        .where(and(eq(organization.id, organizationId), eq(organization.userId, userId)))
        .returning();
      return updated;
    }

    static async delete(organizationId: string, userId: string) {
      const [deleted] = await db.delete(organization)
        .where(and(eq(organization.id, organizationId), eq(organization.userId, userId)))
        .returning();
      return deleted;
    }

    static async activate(organizationId: string, userId: string) {
      const [activated] = await db.update(organization)
        .set({ status: "active" })
        .where(and(eq(organization.id, organizationId), eq(organization.userId, userId)))
        .returning();
      return activated;
    }
}