import { Request, Response } from "express";
import { asyncHandler } from "../../middleware/error-handler.js";
import organizationService from "./organization.service.js";
import { ApiResponse } from "../../shared/utils/api-response.js";
import type { CreateOrganizationInput, UpdateOrganizationInput } from "./organization.schema.js";
import { currentUserId } from "../../shared/utils/helpers.js";

export const getSystemAdminOrganizations = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req?.auth?.user?.id;
    const results = await organizationService.getSystemAdminOrganizations(userId);
    
    ApiResponse.success(res, results.data, results.message);
});

export const getOrganization = asyncHandler(async (req, res) => {
  const { organizationId }: { organizationId: string } = res.locals.validated.params;
  const data = await organizationService.getById(organizationId, currentUserId(req));
  ApiResponse.success(res, data, "Organization retrieved successfully");
});

export const createOrganization = asyncHandler(async (req, res) => {
  const input: CreateOrganizationInput = res.locals.validated.body;
  const data = await organizationService.create(input, currentUserId(req));
  ApiResponse.created(res, data, "Organization created successfully");
});

export const updateOrganization = asyncHandler(async (req, res) => {
  const { organizationId }: { organizationId: string } = res.locals.validated.params;
  const input: UpdateOrganizationInput = res.locals.validated.body;
  const data = await organizationService.update(organizationId, currentUserId(req), input);
  ApiResponse.success(res, data, "Organization updated successfully");
});

export const deleteOrganization = asyncHandler(async (req, res) => {
  const { organizationId }: { organizationId: string } = res.locals.validated.params;
  await organizationService.delete(organizationId, currentUserId(req));
  ApiResponse.success(res, null, "Organization deleted successfully");
});
