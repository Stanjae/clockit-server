import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { organization } from "./organization-schema.js";
import { BillingIntervalEnum, OrganizationSubscriptionStatus, PaymentStatusEnum } from "../../modules/subscription-plans/plans.types.js";

export const billingIntervalEnum = pgEnum("billing_interval", BillingIntervalEnum);

export const subscriptionPlans = pgTable(
  "subscription_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    code: text("code").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),

    amount: integer("amount").notNull().default(0),
    currency: text("currency").notNull().default("NGN"),
    billingInterval: billingIntervalEnum("billing_interval")
      .notNull()
      .default(BillingIntervalEnum.MONTHLY),

    includedEmployees: integer("included_employees").notNull().default(10),
    extraEmployeeAmount: integer("extra_employee_amount").notNull().default(0),

    // Product limits
    maxEmployees: integer("max_employees"),
    maxAdmins: integer("max_admins"),
    maxOffices: integer("max_offices"),

    // Flexible feature configuration
    features: jsonb("features")
      .$type<Record<string, boolean>>()
      .notNull()
      .default({}),

    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),

    isCustomPricing: boolean("is_custom_pricing").notNull().default(false),

    isPublic: boolean("is_public").notNull().default(true),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [uniqueIndex("subscription_plans_code_idx").on(table.code)],
);

export const subscriptionStatusEnum = pgEnum(
  "subscription_status",
  OrganizationSubscriptionStatus,
);

export const organizationSubscriptions = pgTable(
  "organization_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),

    planId: uuid("plan_id")
      .notNull()
      .references(() => subscriptionPlans.id),

    status: subscriptionStatusEnum("status")
      .notNull()
      .default(OrganizationSubscriptionStatus.PENDING),

    billingInterval: billingIntervalEnum("billing_interval")
      .notNull()
      .default(BillingIntervalEnum.MONTHLY),

    baseAmount: integer("base_amount").notNull(),
    extraEmployeeAmount: integer("extra_employee_amount").notNull(),
    includedEmployees: integer("included_employees").notNull(),
    currency: text("currency").notNull().default("NGN"),

    billedEmployeeCount: integer("billed_employee_count").notNull().default(0),

    startedAt: timestamp("started_at", { withTimezone: true }),
    currentPeriodStart: timestamp("current_period_start", {
      withTimezone: true,
    }),
    currentPeriodEnd: timestamp("current_period_end", {
      withTimezone: true,
    }),

    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [uniqueIndex("organization_subscription_unique_idx").on(table.organizationId, table.planId,table.id)],
);

export const paymentStatusEnum = pgEnum("payment_status", PaymentStatusEnum);

export const subscriptionPayments = pgTable("subscription_payments", {
  id: uuid("id").defaultRandom().primaryKey(),

  subscriptionId: uuid("subscription_id")
    .notNull()
    .references(() => organizationSubscriptions.id),

  amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("NGN"),

  status: paymentStatusEnum("status").notNull().default(PaymentStatusEnum.PENDING),

  provider: text("provider").notNull(),
  providerReference: text("provider_reference").notNull().unique(),

  paidAt: timestamp("paid_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
