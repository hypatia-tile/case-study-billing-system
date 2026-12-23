import { ApplicationError } from "./errors";
import { recordTransition } from "./audit";
import type { AppContext } from "./context";
import { DomainError } from "@/domain/errors";
import { sumMoney } from "@/domain/money";
import { assertCanFinalizeRequest, assertCanSubmitCollection } from "@/domain/transitions";
import type { Actor, CollectionOutcome } from "@/domain/types";
import { newId } from "@/infrastructure/ids";
import { logOperation } from "@/infrastructure/logger";

export async function submitCollection(ctx: AppContext, actor: Actor, chargeId: string) {
  const charge = ctx.store.getCharge(chargeId);
  if (!charge) {
    throw new ApplicationError("NOT_FOUND", "Charge was not found.");
  }
  assertCanSubmitCollection(charge.billing_state, charge.collection_state);
  const requestId = newId();
  ctx.store.transaction(() => {
    const current = ctx.store.getCharge(chargeId);
    if (!current) {
      throw new ApplicationError("NOT_FOUND", "Charge was not found.");
    }
    assertCanSubmitCollection(current.billing_state, current.collection_state);
    ctx.store.insertCollectionRequest({
      id: requestId,
      charge_id: current.id,
      status: "PENDING",
      amount_minor: current.amount_minor,
      submitted_at: ctx.clock.timestamp(),
      submitted_by: actor.username,
      failure_reason: null,
      processor_result_id: null,
      completed_at: null,
      version: 1,
    });
    const changes = ctx.store.updateCharge(
      {
        ...current,
        collection_state: "COLLECTION_PENDING",
        version: current.version + 1,
      },
      current.version,
    );
    if (changes !== 1) {
      throw new ApplicationError("CONFLICT", "The charge changed before collection submission.");
    }
    recordTransition(ctx, {
      entityType: "collection_request",
      entityId: requestId,
      fromState: null,
      toState: "PENDING",
      actor: actor.username,
      reason: "submitted",
    });
    recordTransition(ctx, {
      entityType: "charge",
      entityId: current.id,
      fromState: "OUTSTANDING",
      toState: "COLLECTION_PENDING",
      actor: actor.username,
      reason: "collection submitted",
    });
  });

  await ctx.processor.submit({
    requestId,
    chargeId: charge.id,
    amountMinor: charge.amount_minor,
  });
  logOperation({ operation: "submitCollection", outcome: "success", actorId: actor.id, entityId: requestId });
  return requestId;
}

export function applyCollectionResult(
  ctx: AppContext,
  input: {
    requestId: string;
    processorResultId: string;
    outcome: CollectionOutcome;
    failureReason?: string;
    actorLabel?: string;
  },
) {
  const processorResultId = input.processorResultId.trim();
  if (!processorResultId) {
    throw new DomainError("VALIDATION", "Processor result identifier is required.");
  }
  if (ctx.store.findProcessedResult(processorResultId)) {
    logOperation({
      operation: "applyCollectionResult",
      outcome: "success",
      entityId: input.requestId,
      detail: "duplicate ignored",
    });
    return { duplicate: true };
  }

  const request = ctx.store.getCollectionRequest(input.requestId);
  if (!request) {
    throw new ApplicationError("NOT_FOUND", "Collection request was not found.");
  }
  if (request.status !== "PENDING") {
    throw new ApplicationError("CONFLICT", "This collection request already has a final result.");
  }
  assertCanFinalizeRequest(request.status);
  if (input.outcome === "FAILURE" && !input.failureReason?.trim()) {
    throw new DomainError("VALIDATION", "A failure reason is required.");
  }

  const actor = input.actorLabel ?? "simulated-processor";
  ctx.store.transaction(() => {
    if (ctx.store.findProcessedResult(processorResultId)) {
      return;
    }
    const currentRequest = ctx.store.getCollectionRequest(input.requestId);
    const charge = currentRequest ? ctx.store.getCharge(currentRequest.charge_id) : undefined;
    if (!currentRequest || !charge) {
      throw new ApplicationError("NOT_FOUND", "Collection request was not found.");
    }
    if (currentRequest.status !== "PENDING") {
      throw new ApplicationError("CONFLICT", "This collection request already has a final result.");
    }
    const nextRequestStatus = input.outcome === "SUCCESS" ? "SUCCEEDED" : "FAILED";
    const nextCollectionState = input.outcome === "SUCCESS" ? "COLLECTED" : "OUTSTANDING";
    const requestChanges = ctx.store.updateCollectionRequest(
      {
        ...currentRequest,
        status: nextRequestStatus,
        failure_reason: input.outcome === "FAILURE" ? input.failureReason!.trim() : null,
        processor_result_id: processorResultId,
        completed_at: ctx.clock.timestamp(),
        version: currentRequest.version + 1,
      },
      currentRequest.version,
    );
    const chargeChanges = ctx.store.updateCharge(
      {
        ...charge,
        collection_state: nextCollectionState,
        version: charge.version + 1,
      },
      charge.version,
    );
    if (requestChanges !== 1 || chargeChanges !== 1) {
      throw new ApplicationError("CONFLICT", "Collection result could not be applied because the record changed.");
    }
    ctx.store.insertProcessedResult(processorResultId, currentRequest.id, ctx.clock.timestamp());
    recordTransition(ctx, {
      entityType: "collection_request",
      entityId: currentRequest.id,
      fromState: "PENDING",
      toState: nextRequestStatus,
      actor,
      reason: input.outcome === "FAILURE" ? input.failureReason!.trim() : "collection succeeded",
    });
    recordTransition(ctx, {
      entityType: "charge",
      entityId: charge.id,
      fromState: "COLLECTION_PENDING",
      toState: nextCollectionState,
      actor,
      reason: input.outcome === "FAILURE" ? "collection failed" : "collection succeeded",
    });
  });
  logOperation({
    operation: "applyCollectionResult",
    outcome: "success",
    entityId: input.requestId,
    detail: input.outcome,
  });
  return { duplicate: false };
}

export function collectionSummary(ctx: AppContext, period?: string) {
  const charges = ctx.store.listCharges({ period, billingState: "CONFIRMED" });
  const confirmed = sumMoney(charges.map((charge) => charge.amount_minor));
  const collected = sumMoney(
    charges.filter((charge) => charge.collection_state === "COLLECTED").map((charge) => charge.amount_minor),
  );
  const outstanding = sumMoney(
    charges
      .filter((charge) => charge.collection_state === "OUTSTANDING" || charge.collection_state === "COLLECTION_PENDING")
      .map((charge) => charge.amount_minor),
  );
  const failedRequests = ctx.store
    .listCollectionRequests()
    .filter((request) => request.status === "FAILED")
    .filter((request) => {
      if (!period) {
        return true;
      }
      const charge = ctx.store.getCharge(request.charge_id);
      return charge?.billing_period === period;
    });
  return {
    confirmedCount: charges.length,
    confirmedAmount: confirmed,
    collectedAmount: collected,
    outstandingAmount: outstanding,
    failedCount: failedRequests.length,
    pendingCount: charges.filter((charge) => charge.collection_state === "COLLECTION_PENDING").length,
  };
}
