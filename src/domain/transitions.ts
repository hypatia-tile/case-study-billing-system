import { DomainError } from "./errors";
import type {
  BillingState,
  CollectionRequestStatus,
  CollectionState,
  Role,
} from "./types";

export function assertCanModifyCharge(state: BillingState): void {
  if (state !== "UNCONFIRMED") {
    throw new DomainError("INVALID_TRANSITION", "Only an unconfirmed charge can be modified.");
  }
}

export function assertCanCancelCharge(state: BillingState): void {
  if (state !== "UNCONFIRMED") {
    throw new DomainError("INVALID_TRANSITION", "Only an unconfirmed charge can be cancelled.");
  }
}

export function assertCanConfirmCharge(state: BillingState, role: Role): void {
  if (role !== "MANAGER") {
    throw new DomainError("FORBIDDEN", "Only a manager can confirm charges.");
  }
  if (state !== "UNCONFIRMED") {
    throw new DomainError("INVALID_TRANSITION", "Only an unconfirmed charge can be confirmed.");
  }
}

export function assertCanSubmitCollection(
  billingState: BillingState,
  collectionState: CollectionState,
): void {
  if (billingState !== "CONFIRMED") {
    throw new DomainError("INVALID_TRANSITION", "Only a confirmed charge can be submitted for collection.");
  }
  if (collectionState === "COLLECTED") {
    throw new DomainError("INVALID_TRANSITION", "A collected charge cannot be submitted again.");
  }
  if (collectionState === "COLLECTION_PENDING") {
    throw new DomainError("INVALID_TRANSITION", "This charge already has a collection request awaiting a result.");
  }
  if (collectionState !== "OUTSTANDING") {
    throw new DomainError("INVALID_TRANSITION", "This charge is not outstanding.");
  }
}

export function assertCanFinalizeRequest(status: CollectionRequestStatus): void {
  if (status !== "PENDING") {
    throw new DomainError("INVALID_TRANSITION", "Only a pending collection request can receive a final result.");
  }
}

export function deriveCollectionState(
  billingState: BillingState,
  requests: CollectionRequestStatus[],
): CollectionState {
  if (billingState !== "CONFIRMED") {
    return "NOT_COLLECTIBLE";
  }
  if (requests.includes("SUCCEEDED")) {
    return "COLLECTED";
  }
  if (requests.includes("PENDING")) {
    return "COLLECTION_PENDING";
  }
  return "OUTSTANDING";
}
