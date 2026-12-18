import { z } from "zod";
import {
  cloudinaryUrlSchema,
  emailSchema,
  phoneSchema,
  stringSchema,
  uuidSchema,
} from "../../shared/schema/index.js";

const isWorkEmail = (email: string): boolean => {
  const personalDomains = [
    "gmail.com",
    "yahoo.com",
    "outlook.com",
    "hotmail.com",
    "aol.com",
    "mail.com",
    "protonmail.com",
    "yandex.com",
    "icloud.com",
    "msn.com",
  ];

  const domain = email.split("@")[1]?.toLowerCase();
  return domain ? !personalDomains.includes(domain) : false;
};

export const organizationIdSchema = z.object({
  organizationId: uuidSchema(),
});

export const createOrganizationSchema = z.strictObject({
  name: stringSchema().min(1).max(120),
  slug: stringSchema()
    .min(1)
    .max(63)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers, and single hyphens",
    ),
  logo: cloudinaryUrlSchema.optional(),
  email: emailSchema()
    .refine(isWorkEmail, {
      message: "Please enter a valid work email",
    })
    .optional(),
  description: stringSchema().optional(),
  organizationType: stringSchema().nonempty("Organization type is required"),
  industry: stringSchema().nonempty("Industry is required"),
  phone: phoneSchema().optional(),
  country: stringSchema().nonempty("Country is required"),
  timezone: stringSchema()
    .min(1)
    .max(64)
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch (error) {
        if (error instanceof RangeError) return false;
        throw error;
      }
    }, "Invalid time zone"),
});

export const updateOrganizationSchema = createOrganizationSchema
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Provide at least one field to update",
  );

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>;
