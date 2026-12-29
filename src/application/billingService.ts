import { ApplicationError } from "./errors";
import { recordTransition } from "./audit";
import type { AppContext } from "./context";
import { parseBillingPeriod, periodBounds } from "@/domain/billingPeriod";
import { amountForBillingPeriod, isEligibleForPeriod } from "@/domain/eligibility";
import { DomainError } from "@/domain/errors";
import { assertPositiveMoney, parsePositiveYen, sumMoney } from "@/domain/money";
import {
  assertCanCancelCharge,
  assertCanConfirmCharge,
  assertCanModifyCharge,
} from "@/domain/transitions";
import type { Actor } from "@/domain/types";
import { newId } from "@/infrastructure/ids";
import { logOperation } from "@/infrastructure/logger";

function revisionsFor(ctx: AppContext, contractId: string) {
  return ctx.store.listRevisions(contractId).map((revision) => ({
    amountMinor: revision.amount_minor,
    effectiveFrom: revision.effective_from,
    recordedAt: revision.recorded_at,
  }));
}

export function generateCharges(ctx: AppContext, actor: Actor, periodInput: string) {
  const period = parseBillingPeriod(periodInput);
  const runId = newId();
  let created = 0;
  let skipped = 0;
  ctx.store.insertBillingRun({
    id: runId,
    billing_period: period,
    requested_by: actor.username,
    requested_at: ctx.clock.timestamp(),
    created_count: 0,
    skipped_count: 0,
  });
  const contracts = ctx.store.listContractsForGeneration();

  for (const contract of contracts) {
    const existing = ctx.store.findChargeByContractPeriod(contract.id, period);
    const eligible = isEligibleForPeriod({
      customerStatus: contract.customer_status,
      contractStatus: contract.status,
      startDate: contract.start_date,
      endDate: contract.end_date,
      period,
      existingCharge: Boolean(existing),
    });
    if (!eligible) {
      if (existing) {
        skipped += 1;
      }
      continue;
    }

    try {
      ctx.store.transaction(() => {
        const again = ctx.store.findChargeByContractPeriod(contract.id, period);
        if (again) {
          skipped += 1;
          return;
        }
        const amount = amountForBillingPeriod(revisionsFor(ctx, contract.id), period);
        assertPositiveMoney(amount, "Charge amount");
        const chargeId = newId();
        ctx.store.insertCharge({
          id: chargeId,
          contract_id: contract.id,
          customer_id: contract.customer_id,
          billing_run_id: runId,
          billing_period: period,
          amount_minor: amount,
          description: `${contract.service_name} for ${period}`,
          billing_state: "UNCONFIRMED",
          collection_state: "NOT_COLLECTIBLE",
          customer_reference_snapshot: contract.customer_reference,
          customer_name_snapshot: contract.customer_name,
          service_name_snapshot: contract.service_name,
          version: 1,
          generated_at: ctx.clock.timestamp(),
          confirmed_at: null,
          confirmed_by: null,
        });
        recordTransition(ctx, {
          entityType: "charge",
          entityId: chargeId,
          fromState: null,
          toState: "UNCONFIRMED",
          actor: actor.username,
          reason: `generated for ${period}`,
        });
        created += 1;
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes("UNIQUE")) {
        skipped += 1;
        continue;
      }
      throw error;
    }
  }

  ctx.store.updateBillingRunCounts(runId, created, skipped);
  logOperation({
    operation: "generateCharges",
    outcome: "success",
    actorId: actor.id,
    entityId: runId,
    detail: `${period} created=${created} skipped=${skipped}`,
  });
  return { runId, period, created, skipped, missing: listMissingEligibleContracts(ctx, period) };
}

export function listMissingEligibleContracts(ctx: AppContext, periodInput: string) {
  const period = parseBillingPeriod(periodInput);
  return ctx.store.listContractsForGeneration().filter((contract) => {
    const existing = ctx.store.findChargeByContractPeriod(contract.id, period);
    return isEligibleForPeriod({
      customerStatus: contract.customer_status,
      contractStatus: contract.status,
      startDate: contract.start_date,
      endDate: contract.end_date,
      period,
      existingCharge: Boolean(existing),
    });
  });
}

export function modifyCharge(
  ctx: AppContext,
  actor: Actor,
  input: { chargeId: string; amountYen: string; description: string },
) {
  const charge = ctx.store.getCharge(input.chargeId);
  if (!charge) {
    throw new ApplicationError("NOT_FOUND", "Charge was not found.");
  }
  assertCanModifyCharge(charge.billing_state);
  const amount = parsePositiveYen(input.amountYen, "Charge amount");
  const description = input.description.trim();
  if (!description) {
    throw new DomainError("VALIDATION", "Description is required.");
  }
  ctx.store.transaction(() => {
    const changes = ctx.store.updateCharge(
      {
        ...charge,
        amount_minor: amount,
        description,
        version: charge.version + 1,
      },
      charge.version,
    );
    if (changes !== 1) {
      throw new ApplicationError("CONFLICT", "The charge changed while you were editing it. Reload and try again.");
    }
    recordTransition(ctx, {
      entityType: "charge",
      entityId: charge.id,
      fromState: "UNCONFIRMED",
      toState: "UNCONFIRMED",
      actor: actor.username,
      reason: `modified amount to ${amount}`,
    });
  });
  logOperation({ operation: "modifyCharge", outcome: "success", actorId: actor.id, entityId: charge.id });
}

export function cancelCharge(ctx: AppContext, actor: Actor, chargeId: string) {
  const charge = ctx.store.getCharge(chargeId);
  if (!charge) {
    throw new ApplicationError("NOT_FOUND", "Charge was not found.");
  }
  assertCanCancelCharge(charge.billing_state);
  ctx.store.transaction(() => {
    const changes = ctx.store.updateCharge(
      {
        ...charge,
        billing_state: "CANCELLED",
        collection_state: "NOT_COLLECTIBLE",
        version: charge.version + 1,
      },
      charge.version,
    );
    if (changes !== 1) {
      throw new ApplicationError("CONFLICT", "The charge changed before cancellation. Reload and try again.");
    }
    recordTransition(ctx, {
      entityType: "charge",
      entityId: charge.id,
      fromState: "UNCONFIRMED",
      toState: "CANCELLED",
      actor: actor.username,
      reason: "cancelled",
    });
  });
  logOperation({ operation: "cancelCharge", outcome: "success", actorId: actor.id, entityId: charge.id });
}

export function confirmCharges(ctx: AppContext, actor: Actor, chargeIds: string[]) {
  if (chargeIds.length === 0) {
    throw new DomainError("VALIDATION", "Select at least one charge to confirm.");
  }
  ctx.store.transaction(() => {
    for (const chargeId of chargeIds) {
      const charge = ctx.store.getCharge(chargeId);
      if (!charge) {
        throw new ApplicationError("NOT_FOUND", "One of the selected charges was not found.");
      }
      assertCanConfirmCharge(charge.billing_state, actor.role);
      const changes = ctx.store.updateCharge(
        {
          ...charge,
          billing_state: "CONFIRMED",
          collection_state: "OUTSTANDING",
          version: charge.version + 1,
          confirmed_at: ctx.clock.timestamp(),
          confirmed_by: actor.username,
        },
        charge.version,
      );
      if (changes !== 1) {
        throw new ApplicationError("CONFLICT", "A selected charge changed before confirmation. No charges were confirmed.");
      }
      recordTransition(ctx, {
        entityType: "charge",
        entityId: charge.id,
        fromState: "UNCONFIRMED",
        toState: "CONFIRMED",
        actor: actor.username,
        reason: "confirmed",
      });
    }
  });
  logOperation({
    operation: "confirmCharges",
    outcome: "success",
    actorId: actor.id,
    detail: `count=${chargeIds.length}`,
  });
}

export function chargeTotals(charges: Array<{ amount_minor: number }>) {
  return sumMoney(charges.map((charge) => charge.amount_minor));
}

export function periodLabel(period: string) {
  const bounds = periodBounds(period);
  return `${bounds.start} to ${bounds.end}`;
}
