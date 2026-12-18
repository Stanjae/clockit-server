import { db } from "../index.js";
import { subscriptionPlans } from "../schema/subscription-schema.js";
import { BillingIntervalEnum } from "../../modules/subscription-plans/plans.types.js";

const plans: (typeof subscriptionPlans.$inferInsert)[] = [
  {
    code: "FREE",
    name: "Free",
    description:
      "Get started with Clockit's essential workforce management features.",

    amount: 0,
    currency: "NGN",
    billingInterval: BillingIntervalEnum.MONTHLY,

    includedEmployees: 10,
    extraEmployeeAmount: 0,
    maxEmployees: 10,

    isCustomPricing: false,
    isPublic: true,
    isActive: true,
    sortOrder: 1,

    features: {
      attendanceTracking: true,
      employeeManagement: true,
      basicReports: true,
      shiftManagement: false,
      geofencing: false,
      qrVerification: false,
      advancedReports: false,
      auditLogs: false,
      apiAccess: false,
      prioritySupport: false,
    },
  },

  {
    code: "STARTER",
    name: "Starter",
    description: "Essential workforce management for growing teams.",

    amount: 500_000, // ₦5,000
    currency: "NGN",
    billingInterval: BillingIntervalEnum.MONTHLY,

    includedEmployees: 25,
    extraEmployeeAmount: 20_000, // ₦200
    maxEmployees: 100,

    isCustomPricing: false,
    isPublic: true,
    isActive: true,
    sortOrder: 2,

    features: {
      attendanceTracking: true,
      employeeManagement: true,
      basicReports: true,
      shiftManagement: true,
      geofencing: true,
      qrVerification: false,
      advancedReports: false,
      auditLogs: false,
      apiAccess: false,
      prioritySupport: false,
    },
  },

  {
    code: "BUSINESS",
    name: "Business",
    description: "Advanced workforce management for established organizations.",

    amount: 1_500_000, // ₦15,000
    currency: "NGN",
    billingInterval: BillingIntervalEnum.MONTHLY,

    includedEmployees: 100,
    extraEmployeeAmount: 15_000, // ₦150
    maxEmployees: 500,

    isCustomPricing: false,
    isPublic: true,
    isActive: true,
    sortOrder: 3,

    features: {
      attendanceTracking: true,
      employeeManagement: true,
      basicReports: true,
      shiftManagement: true,
      geofencing: true,
      qrVerification: true,
      advancedReports: true,
      auditLogs: true,
      apiAccess: false,
      prioritySupport: false,
    },
  },

  {
    code: "ENTERPRISE",
    name: "Enterprise",
    description: "Custom workforce management for large organizations.",

    amount: 0,
    currency: "NGN",
    billingInterval: BillingIntervalEnum.MONTHLY,

    includedEmployees: 0,
    extraEmployeeAmount: 0,
    maxEmployees: null,

    isCustomPricing: true,
    isPublic: true,
    isActive: true,
    sortOrder: 4,

    features: {
      attendanceTracking: true,
      employeeManagement: true,
      basicReports: true,
      shiftManagement: true,
      geofencing: true,
      qrVerification: true,
      advancedReports: true,
      auditLogs: true,
      apiAccess: true,
      prioritySupport: true,
    },
  },
];

export async function seedSubscriptionPlans() {
  for (const plan of plans) {
    await db
      .insert(subscriptionPlans)
      .values(plan)
      .onConflictDoUpdate({
        target: subscriptionPlans.code,
        set: {
          name: plan.name,
          description: plan.description,
          amount: plan.amount,
          currency: plan.currency,
          billingInterval: plan.billingInterval,
          includedEmployees: plan.includedEmployees,
          extraEmployeeAmount: plan.extraEmployeeAmount,
          maxEmployees: plan.maxEmployees,
          features: plan.features,
          isCustomPricing: plan.isCustomPricing,
          isPublic: plan.isPublic,
          isActive: plan.isActive,
          sortOrder: plan.sortOrder,
          updatedAt: new Date(),
        },
      });
  }
}
