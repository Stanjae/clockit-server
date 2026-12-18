import { env } from "../../../config/env.js";
import { TInitializePaymentProviderPayload } from "../payments.types.js";

const paystackService = {
  initializePayment: async ({
    customer,
    calculatedGrandTotal,
    checkoutSessionId,
    subscriptionPlanCode,
    paymentMethod,
  }: TInitializePaymentProviderPayload) => {
    const res = await fetch(`${env.PAYSTACK_API_URL}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: customer.email,
        amount: calculatedGrandTotal, // Paystack uses kobo
        reference: checkoutSessionId,
        metadata: {
          customerId: customer.id,
          checkoutSessionId,
          subscriptionPlanCode,
          paymentMethod,
        },
      }),
    });

    const data = await res.json();
    return {
      paymentUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      status: "pending" as const,
    };
  },
};

export default paystackService;
