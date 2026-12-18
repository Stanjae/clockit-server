export enum TPaymentMethod {
  Wallet = "wallet",
  Paystack = "paystack",
}

export type TInitializePaymentProviderPayload = {
  customer: {
    id: string;
    email: string;
    organizationId: string;
    name: string;
  };
  checkoutSessionId: string;
  paymentMethod: TPaymentMethod;
  subscriptionPlanCode: string;
  billingCycle: string;
  calculatedGrandTotal: number;
  calculatedTotalAmount: number;
  calculatedAddonTotal: number;
  calculatedVAT: number;
  calculatedExtraEmployeeCount: number;
};

export type TInitializePaymentProviderResult = {
  paymentUrl: string;
  accessCode: string;
  status: "pending" | "successful";
};
