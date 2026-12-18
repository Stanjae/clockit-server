export enum PlanCode {
    FREE = "FREE",
    STARTER = "STARTER",
    BUSINESS = "BUSINESS"
}

export enum OrganizationSubscriptionStatus {
  PENDING = "pending",
  TRIALING = "trialing",
  ACTIVE = "active",
  PAST_DUE = "past_due",
  CANCELLED = "cancelled",
  EXPIRED = "expired",
}

export enum PaymentStatusEnum {
  PENDING = "pending",
  SUCCESSFUL = "successful",
  FAILED = "failed",
  REFUNDED = "refunded",
}

export enum BillingIntervalEnum {
  MONTHLY = "monthly",
  YEARLY = "yearly",
  LIFETIME = "lifetime"
}