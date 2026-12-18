import { TPaymentMethod } from "./payments.types.js";
import paystackService from "./providers/paystack.js";
import walletService from "./providers/wallet.js";

export const getPaymentProvider = (paymentMethod: TPaymentMethod) => {
  switch (paymentMethod) {
    case TPaymentMethod.Wallet:
      return walletService;
    case TPaymentMethod.Paystack:
      return paystackService;
    default:
      return paystackService;
  }
};
