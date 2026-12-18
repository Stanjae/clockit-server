import { Router } from "express";
import { authenticate } from "../../middleware/authentication-middleware.js";
import { authorizeSystemAdmins } from "../../middleware/authorization.middleware.js";
import * as OrganizationController from "./organization.controller.js";
import { validateDto } from "../../middleware/validateDto.middleware.js";
import {
  createOrganizationSchema,
  organizationIdSchema,
  updateOrganizationSchema,
} from "./organization.schema.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorizeSystemAdmins,
  OrganizationController.getSystemAdminOrganizations,
);

router.post(
  "/",
  authenticate,
  authorizeSystemAdmins,
  validateDto(createOrganizationSchema),
  OrganizationController.createOrganization,
);
router.get(
  "/:organizationId",
  authenticate,
  authorizeSystemAdmins,
  validateDto(organizationIdSchema, "params"),
  OrganizationController.getOrganization,
);
router.patch(
  "/:organizationId",
  authenticate,
  authorizeSystemAdmins,
  validateDto(organizationIdSchema, "params"),
  validateDto(updateOrganizationSchema),
  OrganizationController.updateOrganization,
);
router.delete(
  "/:organizationId",
  authenticate,
  authorizeSystemAdmins,
  validateDto(organizationIdSchema, "params"),
  OrganizationController.deleteOrganization,
);

export default router;
