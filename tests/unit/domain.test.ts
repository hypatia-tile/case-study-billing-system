import { describe, expect, it } from "vitest";
import { amountForBillingPeriod, isEligibleForPeriod } from "@/domain/eligibility";
import { parsePositiveYen, sumMoney } from "@/domain/money";
import { periodBounds } from "@/domain/billingPeriod";
import {
  assertCanConfirmCharge,
  assertCanSubmitCollection,
  deriveCollectionState,
} from "@/domain/transitions";

describe("money", () => {
  it("TP-036 TP-042 rejects non-integer and non-positive amounts", () => {
    expect(() => parsePositiveYen("12.5")).toThrow();
    expect(() => parsePositiveYen("0")).toThrow();
    expect(() => parsePositiveYen("-3")).toThrow();
    expect(parsePositiveYen("12000")).toBe(12000);
    expect(sumMoney([12000, 8800])).toBe(20800);
  });
});

describe("billing period boundaries", () => {
  it("TP-041 computes April bounds", () => {
    expect(periodBounds("2026-04")).toEqual({ start: "2026-04-01", end: "2026-04-30" });
  });

  it("TP-041 treats a contract starting on the last day as eligible", () => {
    expect(
      isEligibleForPeriod({
        customerStatus: "ACTIVE",
        contractStatus: "ACTIVE",
        startDate: "2026-04-30",
        endDate: null,
        period: "2026-04",
        existingCharge: false,
      }),
    ).toBe(true);
  });

  it("TP-041 rejects a contract starting after the period", () => {
    expect(
      isEligibleForPeriod({
        customerStatus: "ACTIVE",
        contractStatus: "ACTIVE",
        startDate: "2026-05-01",
        endDate: null,
        period: "2026-04",
        existingCharge: false,
      }),
    ).toBe(false);
  });
});

describe("amount selection", () => {
  const revisions = [
    { amountMinor: 10000, effectiveFrom: "2026-01-01", recordedAt: "2026-01-01T00:00:00.000Z" },
    { amountMinor: 15000, effectiveFrom: "2026-04-01", recordedAt: "2026-03-20T00:00:00.000Z" },
    { amountMinor: 18000, effectiveFrom: "2026-04-02", recordedAt: "2026-04-02T00:00:00.000Z" },
  ];

  it("TP-011 uses a revision effective on the first day", () => {
    expect(amountForBillingPeriod(revisions, "2026-04")).toBe(15000);
  });

  it("TP-011 ignores a revision effective on the second day for the current period", () => {
    expect(amountForBillingPeriod(revisions, "2026-04")).toBe(15000);
    expect(amountForBillingPeriod(revisions, "2026-05")).toBe(18000);
  });
});

describe("state transitions", () => {
  it("TP-002 TP-022 confirmation requires a manager and an unconfirmed charge", () => {
    expect(() => assertCanConfirmCharge("UNCONFIRMED", "OPERATOR")).toThrow(/manager/);
    expect(() => assertCanConfirmCharge("CONFIRMED", "MANAGER")).toThrow();
    expect(() => assertCanConfirmCharge("UNCONFIRMED", "MANAGER")).not.toThrow();
  });

  it("TP-026 rejects submission unless the charge is confirmed and outstanding", () => {
    expect(() => assertCanSubmitCollection("UNCONFIRMED", "NOT_COLLECTIBLE")).toThrow();
    expect(() => assertCanSubmitCollection("CONFIRMED", "COLLECTED")).toThrow();
    expect(() => assertCanSubmitCollection("CONFIRMED", "OUTSTANDING")).not.toThrow();
  });

  it("derives collection state from request outcomes", () => {
    expect(deriveCollectionState("CONFIRMED", ["FAILED"])).toBe("OUTSTANDING");
    expect(deriveCollectionState("CONFIRMED", ["FAILED", "SUCCEEDED"])).toBe("COLLECTED");
  });
});
