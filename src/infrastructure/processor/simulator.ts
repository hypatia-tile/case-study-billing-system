import type { CollectionOutcome } from "@/domain/types";

export type ProcessorSubmission = {
  requestId: string;
  chargeId: string;
  amountMinor: number;
};

export type ProcessorResult = {
  requestId: string;
  processorResultId: string;
  outcome: CollectionOutcome;
  failureReason?: string;
};

export interface PaymentProcessor {
  submit(submission: ProcessorSubmission): Promise<void>;
}

/** Accepts collection requests and leaves result delivery to an explicit later step. */
export class SimulatedPaymentProcessor implements PaymentProcessor {
  readonly accepted: ProcessorSubmission[] = [];

  async submit(submission: ProcessorSubmission): Promise<void> {
    this.accepted.push(submission);
  }
}
