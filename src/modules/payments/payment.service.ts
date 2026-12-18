import { AuthenticatedRequest } from "../../shared/types/generics.types.js";
import { InitializePaymentInput } from "./payment.schema.js";
import { PaymentRepository } from "./payments.repository.js";

class PaymentService {
  async initializePayment(
    inputDto: InitializePaymentInput,
    user: AuthenticatedRequest['auth']['user'] | undefined,
  ) {
    const data = await PaymentRepository.initializePayment(inputDto, user);
    return {
      data,
      message: "Payment initialized successfully",
    };
  }
}

export const paymentService = new PaymentService();
