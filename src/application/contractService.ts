import { ApplicationError } from "./errors";
import { recordTransition } from "./audit";
import type { AppContext } from "./context";
import { assertDateOrder, parseIsoDate } from "@/domain/dates";
import { DomainError } from "@/domain/errors";
import { amountEffectiveOn } from "@/domain/eligibility";
import { parsePositiveYen } from "@/domain/money";
import type { Actor } from "@/domain/types";
import { newId } from "@/infrastructure/ids";
import { logOperation } from "@/infrastructure/logger";

export function createContract(
  ctx: AppContext,
  actor: Actor,
  input: {
    customerId: string;
    serviceName: string;
    amountYen: string;
    startDate: string;
    endDate?: string;
  },
) {
  const customer = ctx.store.getCustomer(input.customerId);
  if (!customer) {
    throw new ApplicationError("NOT_FOUND", "Customer was not found.");
  }
  if (customer.status !== "ACTIVE") {
    throw new ApplicationError("CONFLICT", "A contract cannot be created for an inactive customer.");
  }
  const serviceName = input.serviceName.trim();
  if (!serviceName) {
    throw new DomainError("VALIDATION", "Service name is required.");
  }
  const amount = parsePositiveYen(input.amountYen, "Recurring amount");
  const startDate = parseIsoDate(input.startDate, "Start date");
  const endDate = input.endDate?.trim() ? parseIsoDate(input.endDate, "End date") : null;
  assertDateOrder(startDate, endDate);
  const now = ctx.clock.timestamp();
  const contract = {
    id: newId(),
    customer_id: customer.id,
    service_name: serviceName,
    start_date: startDate,
    end_date: endDate,
    status: "ACTIVE" as const,
    current_amount_minor: amount,
    created_at: now,
  };
  ctx.store.transaction(() => {
    ctx.store.insertContract(contract);
    ctx.store.insertRevision({
      id: newId(),
      contract_id: contract.id,
      amount_minor: amount,
      effective_from: startDate,
      recorded_at: now,
    });
    recordTransition(ctx, {
      entityType: "contract",
      entityId: contract.id,
      fromState: null,
      toState: "ACTIVE",
      actor: actor.username,
      reason: "created",
    });
  });
  logOperation({ operation: "createContract", outcome: "success", actorId: actor.id, entityId: contract.id });
  return contract;
}

export function reviseContractAmount(
  ctx: AppContext,
  actor: Actor,
  input: { contractId: string; amountYen: string; effectiveFrom: string },
) {
  const contract = ctx.store.getContract(input.contractId);
  if (!contract) {
    throw new ApplicationError("NOT_FOUND", "Contract was not found.");
  }
  if (contract.status !== "ACTIVE") {
    throw new ApplicationError("CONFLICT", "A terminated contract cannot receive a new amount.");
  }
  const amount = parsePositiveYen(input.amountYen, "Recurring amount");
  const effectiveFrom = parseIsoDate(input.effectiveFrom, "Effective date");
  if (effectiveFrom < contract.start_date) {
    throw new DomainError("INVALID_DATE", "Effective date must not precede the contract start date.");
  }
  const now = ctx.clock.timestamp();
  ctx.store.transaction(() => {
    ctx.store.insertRevision({
      id: newId(),
      contract_id: contract.id,
      amount_minor: amount,
      effective_from: effectiveFrom,
      recorded_at: now,
    });
    const revisions = ctx.store.listRevisions(contract.id).map((revision) => ({
      amountMinor: revision.amount_minor,
      effectiveFrom: revision.effective_from,
      recordedAt: revision.recorded_at,
    }));
    const currentAmount = amountEffectiveOn(revisions, ctx.clock.today());
    ctx.store.updateContract({ ...contract, current_amount_minor: currentAmount });
    recordTransition(ctx, {
      entityType: "contract",
      entityId: contract.id,
      fromState: "ACTIVE",
      toState: "ACTIVE",
      actor: actor.username,
      reason: `amount revised to ${amount} effective ${effectiveFrom}`,
    });
  });
  logOperation({ operation: "reviseContractAmount", outcome: "success", actorId: actor.id, entityId: contract.id });
}

export function terminateContract(
  ctx: AppContext,
  actor: Actor,
  input: { contractId: string; endDate: string },
) {
  const contract = ctx.store.getContract(input.contractId);
  if (!contract) {
    throw new ApplicationError("NOT_FOUND", "Contract was not found.");
  }
  if (contract.status !== "ACTIVE") {
    throw new ApplicationError("CONFLICT", "Contract is already terminated.");
  }
  const endDate = parseIsoDate(input.endDate, "Termination date");
  assertDateOrder(contract.start_date, endDate, "Termination date");
  ctx.store.transaction(() => {
    ctx.store.updateContract({
      ...contract,
      status: "TERMINATED",
      end_date: endDate,
    });
    recordTransition(ctx, {
      entityType: "contract",
      entityId: contract.id,
      fromState: "ACTIVE",
      toState: "TERMINATED",
      actor: actor.username,
      reason: `terminated on ${endDate}`,
    });
  });
  logOperation({ operation: "terminateContract", outcome: "success", actorId: actor.id, entityId: contract.id });
}
