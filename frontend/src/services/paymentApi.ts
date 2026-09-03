import { api } from "../api/client";

export interface SubmitPaymentInput {
  registrationNumber: string;
  paymentReference: string;
  amountPaid: number;
  paymentDate: string;
  proof?: File | null;
}

export async function submitPayment(
  input: SubmitPaymentInput
): Promise<{ status: string; message: string }> {
  const form = new FormData();
  form.set("registrationNumber", input.registrationNumber);
  form.set("paymentReference", input.paymentReference);
  form.set("amountPaid", String(input.amountPaid));
  form.set("paymentDate", input.paymentDate);
  if (input.proof) form.set("proof", input.proof);
  return api.postForm("/payments/submit", form);
}
