import { SubscriptionPlansRepository } from "./plans.repository.js";
import type { ValidatePlanInput } from "./plans.schema.js";

class SubscriptionPlansService {
  async getSubscriptionPlans(ownerId?: string) {
    const data =
      await SubscriptionPlansRepository.getSubscriptionPlans(ownerId);
    return { message: "Subscription plans retrieved successfully", data };
  }

  async validatePlan(input: ValidatePlanInput, ownerId: string) {
    const data = await SubscriptionPlansRepository.validatePlan(input, ownerId);
    return { message: "Plan validated successfully", data: { checkoutKey: data } };
  }

  async getSubscriptionPlanById(id: string) {
    const data = await SubscriptionPlansRepository.getSubscriptionPlanById(id);
    return { message: "Subscription plan retrieved successfully", data };
  }

  async getOrganizationPlanDetails(organizationId: string) {
    const data = await SubscriptionPlansRepository.getOrganizationPlanDetails(organizationId);
    return { message: "Organization plan details retrieved successfully", data: data[0] };
  }
}

const subscriptionPlansService = new SubscriptionPlansService();
export default subscriptionPlansService;