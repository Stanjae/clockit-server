import { AppError } from "../../middleware/error-handler.js";
import { OrganizationRepository } from "./organization.repository.js";
import type { CreateOrganizationInput, UpdateOrganizationInput } from "./organization.schema.js";

function isSlugConflict(error: unknown): boolean {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== "object") {
    return false;
  }
  const cause = error.cause;
  return "code" in cause && cause.code === "23505" &&
    "constraint" in cause && cause.constraint === "organizations_slug_unique";
}

class OrganizationService {
  async getSystemAdminOrganizations(userId: string | undefined) {
    if (!userId) {
      throw new AppError(400, "User ID is required");
    }

    const data =
      await OrganizationRepository.getSystemAdminOrganizations(userId);
    return { message: "User organizations retrieved successfully", data };
  }

  async getById(organizationId: string, userId: string) {
    const data = await OrganizationRepository.getById(organizationId, userId);
    if (!data) throw new AppError(404, "Organization not found");
    return data;
  }

  async create(input: CreateOrganizationInput, userId: string) {
    return OrganizationRepository.create(input, userId);
  }

  async update(organizationId: string, userId: string, input: UpdateOrganizationInput) {
    try {
      const data = await OrganizationRepository.update(organizationId, userId, input);
      if (!data) throw new AppError(404, "Organization not found");
      return data;
    } catch (error) {
      if (isSlugConflict(error)) throw new AppError(409, "Organization slug is already in use");
      throw error;
    }
  }

  async delete(organizationId: string, userId: string) {
    const data = await OrganizationRepository.delete(organizationId, userId);
    if (!data) throw new AppError(404, "Organization not found");
    return data;
  }
}

const organizationService = new OrganizationService();
export default organizationService;
