export type Role = "OPERATOR" | "MANAGER";
export type CustomerStatus = "ACTIVE" | "INACTIVE";
export type ContractStatus = "ACTIVE" | "TERMINATED";
export type BillingState = "UNCONFIRMED" | "CONFIRMED" | "CANCELLED";
export type CollectionState =
  | "NOT_COLLECTIBLE"
  | "OUTSTANDING"
  | "COLLECTION_PENDING"
  | "COLLECTED";
export type CollectionRequestStatus = "PENDING" | "SUCCEEDED" | "FAILED";
export type CollectionOutcome = "SUCCESS" | "FAILURE";

export type Actor = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
};
