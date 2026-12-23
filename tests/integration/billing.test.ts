import { describe, expect, it } from "vitest";
import { createTestContext, seedContract } from "../helpers";
import { deactivateCustomer, registerCustomer, updateCustomer } from "@/application/customerService";
import { reviseContractAmount, terminateContract } from "@/application/contractService";
import {
  cancelCharge,
  confirmCharges,
  generateCharges,
  listMissingEligibleContracts,
  modifyCharge,
} from "@/application/billingService";
import { applyCollectionResult, collectionSummary, submitCollection } from "@/application/collectionService";
import { signIn } from "@/application/authService";

describe("customer and contract rules", () => {
  it("TP-003 rejects a duplicate customer reference", async () => {
    const { ctx, operator } = await createTestContext();
    registerCustomer(ctx, operator, { reference: "C-1", name: "One", email: "one@example.test" });
    expect(() =>
      registerCustomer(ctx, operator, { reference: "C-1", name: "Two", email: "two@example.test" }),
    ).toThrow(/unique/);
  });

  it("TP-007 refuses deactivation while a contract is active", async () => {
    const { ctx, operator } = await createTestContext();
    const { customer } = seedContract(ctx, operator);
    expect(() => deactivateCustomer(ctx, operator, customer.id)).toThrow(/Terminate active contracts/);
  });

  it("TP-005 TP-010 keeps charge snapshots after master data changes", async () => {
    const { ctx, operator, manager } = await createTestContext();
    const { customer, contract } = seedContract(ctx, operator, { amountYen: "10000" });
    generateCharges(ctx, operator, "2026-04");
    const charge = ctx.store.listCharges({ period: "2026-04" })[0];
    confirmCharges(ctx, manager, [charge.id]);
    updateCustomer(ctx, operator, {
      id: customer.id,
      reference: customer.reference,
      name: "Renamed Customer",
      email: customer.email,
    });
    reviseContractAmount(ctx, operator, {
      contractId: contract.id,
      amountYen: "20000",
      effectiveFrom: "2026-05-01",
    });
    const stored = ctx.store.getCharge(charge.id)!;
    expect(stored.customer_name_snapshot).toBe("Sample Customer");
    expect(stored.amount_minor).toBe(10000);
  });
});

describe("billing generation and confirmation", () => {
  it("TP-014 TP-016 generates once and skips a repeated run", async () => {
    const { ctx, operator } = await createTestContext();
    seedContract(ctx, operator);
    const first = generateCharges(ctx, operator, "2026-04");
    const second = generateCharges(ctx, operator, "2026-04");
    expect(first.created).toBe(1);
    expect(second.created).toBe(0);
    expect(second.skipped).toBe(1);
    expect(ctx.store.listCharges({ period: "2026-04" })).toHaveLength(1);
  });

  it("TP-015 TP-018 does not bill an ineligible contract and lists missing eligible charges", async () => {
    const { ctx, operator } = await createTestContext();
    seedContract(ctx, operator, { startDate: "2026-05-01", reference: "C-FUTURE" });
    seedContract(ctx, operator, { startDate: "2026-01-01", reference: "C-NOW" });
    expect(listMissingEligibleContracts(ctx, "2026-04")).toHaveLength(1);
    const result = generateCharges(ctx, operator, "2026-04");
    expect(result.created).toBe(1);
    expect(listMissingEligibleContracts(ctx, "2026-04")).toHaveLength(0);
  });

  it("TP-019 TP-020 TP-021 TP-025 modifies and cancels only unconfirmed charges", async () => {
    const { ctx, operator, manager } = await createTestContext();
    seedContract(ctx, operator);
    generateCharges(ctx, operator, "2026-04");
    const charge = ctx.store.listCharges({ period: "2026-04" })[0];
    modifyCharge(ctx, operator, { chargeId: charge.id, amountYen: "13000", description: "Adjusted" });
    expect(ctx.store.getCharge(charge.id)?.amount_minor).toBe(13000);
    cancelCharge(ctx, operator, charge.id);
    expect(ctx.store.getCharge(charge.id)?.billing_state).toBe("CANCELLED");
    expect(() => confirmCharges(ctx, manager, [charge.id])).toThrow();
    const again = generateCharges(ctx, operator, "2026-04");
    expect(again.created).toBe(0);
    expect(ctx.store.listCharges({ period: "2026-04" })).toHaveLength(1);
  });

  it("TP-002 TP-023 confirms atomically and refuses an operator", async () => {
    const { ctx, operator, manager } = await createTestContext();
    seedContract(ctx, operator, { reference: "C-A" });
    seedContract(ctx, operator, { reference: "C-B" });
    generateCharges(ctx, operator, "2026-04");
    const charges = ctx.store.listCharges({ period: "2026-04" });
    expect(() => confirmCharges(ctx, operator, [charges[0].id])).toThrow(/manager/);
    cancelCharge(ctx, operator, charges[1].id);
    expect(() => confirmCharges(ctx, manager, [charges[0].id, charges[1].id])).toThrow();
    expect(ctx.store.getCharge(charges[0].id)?.billing_state).toBe("UNCONFIRMED");
    confirmCharges(ctx, manager, [charges[0].id]);
    expect(ctx.store.getCharge(charges[0].id)?.billing_state).toBe("CONFIRMED");
    expect(() =>
      modifyCharge(ctx, operator, { chargeId: charges[0].id, amountYen: "1", description: "nope" }),
    ).toThrow();
  });

  it("TP-012 termination stops a later period and keeps the current charge", async () => {
    const { ctx, operator } = await createTestContext();
    const { contract } = seedContract(ctx, operator);
    generateCharges(ctx, operator, "2026-04");
    terminateContract(ctx, operator, { contractId: contract.id, endDate: "2026-04-20" });
    const may = generateCharges(ctx, operator, "2026-05");
    expect(may.created).toBe(0);
    expect(ctx.store.listCharges({ period: "2026-04" })).toHaveLength(1);
  });
});

describe("collection", () => {
  async function confirmedCharge() {
    const setup = await createTestContext();
    seedContract(setup.ctx, setup.operator);
    generateCharges(setup.ctx, setup.operator, "2026-04");
    const charge = setup.ctx.store.listCharges({ period: "2026-04" })[0];
    confirmCharges(setup.ctx, setup.manager, [charge.id]);
    return { ...setup, chargeId: charge.id };
  }

  it("TP-026 refuses submission of an unconfirmed charge", async () => {
    const { ctx, operator } = await createTestContext();
    seedContract(ctx, operator);
    generateCharges(ctx, operator, "2026-04");
    const charge = ctx.store.listCharges({ period: "2026-04" })[0];
    await expect(submitCollection(ctx, operator, charge.id)).rejects.toThrow(/confirmed/);
  });

  it("TP-028 TP-031 settles once when a success result is delivered twice", async () => {
    const { ctx, operator, chargeId } = await confirmedCharge();
    const requestId = await submitCollection(ctx, operator, chargeId);
    applyCollectionResult(ctx, {
      requestId,
      processorResultId: "result-1",
      outcome: "SUCCESS",
    });
    const duplicate = applyCollectionResult(ctx, {
      requestId,
      processorResultId: "result-1",
      outcome: "SUCCESS",
    });
    expect(duplicate.duplicate).toBe(true);
    expect(ctx.store.getCharge(chargeId)?.collection_state).toBe("COLLECTED");
    expect(collectionSummary(ctx, "2026-04").collectedAmount).toBe(12000);
  });

  it("TP-029 TP-030 records failure, keeps the obligation, and allows retry", async () => {
    const { ctx, operator, chargeId } = await confirmedCharge();
    const first = await submitCollection(ctx, operator, chargeId);
    applyCollectionResult(ctx, {
      requestId: first,
      processorResultId: "fail-1",
      outcome: "FAILURE",
      failureReason: "Insufficient simulated funds",
    });
    expect(ctx.store.getCharge(chargeId)?.collection_state).toBe("OUTSTANDING");
    expect(ctx.store.getCollectionRequest(first)?.failure_reason).toBe("Insufficient simulated funds");
    const second = await submitCollection(ctx, operator, chargeId);
    applyCollectionResult(ctx, {
      requestId: second,
      processorResultId: "ok-2",
      outcome: "SUCCESS",
    });
    expect(ctx.store.getCharge(chargeId)?.collection_state).toBe("COLLECTED");
    expect(collectionSummary(ctx, "2026-04").outstandingAmount).toBe(0);
  });

  it("TP-032 rejects a conflicting result for a finalized request", async () => {
    const { ctx, operator, chargeId } = await confirmedCharge();
    const requestId = await submitCollection(ctx, operator, chargeId);
    applyCollectionResult(ctx, {
      requestId,
      processorResultId: "fail-1",
      outcome: "FAILURE",
      failureReason: "Declined",
    });
    expect(() =>
      applyCollectionResult(ctx, {
        requestId,
        processorResultId: "success-2",
        outcome: "SUCCESS",
      }),
    ).toThrow(/final result/);
  });

  it("TP-035 records confirmation and collection history", async () => {
    const { ctx, operator, chargeId } = await confirmedCharge();
    const requestId = await submitCollection(ctx, operator, chargeId);
    applyCollectionResult(ctx, {
      requestId,
      processorResultId: "ok-1",
      outcome: "SUCCESS",
    });
    const history = ctx.store.listTransitions("charge", chargeId).map((entry) => entry.to_state);
    expect(history).toContain("CONFIRMED");
    expect(history).toContain("COLLECTION_PENDING");
    expect(history).toContain("COLLECTED");
  });
});

describe("authentication", () => {
  it("TP-038 stores a password hash rather than the password", async () => {
    const { ctx } = await createTestContext();
    const user = ctx.store.findUserByUsername("manager")!;
    expect(user.password_hash).not.toContain("manager-pass");
    const actor = await signIn(ctx, "manager", "manager-pass");
    expect(actor.role).toBe("MANAGER");
    await expect(signIn(ctx, "manager", "wrong")).rejects.toThrow(/incorrect/);
  });
});
