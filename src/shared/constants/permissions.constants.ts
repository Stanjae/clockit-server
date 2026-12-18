export const PERMISSIONS = [
  "organization:view",
  "organization:manage",
  "employees:view",
  "employees:manage",
  "attendance:view_own",
  "attendance:clock_in_out",
  "attendance:view_all",
  "attendance:manage",
  "profile:view_own",
  "profile:update_own",
] as const;

export type Permission = (typeof PERMISSIONS)[number];
