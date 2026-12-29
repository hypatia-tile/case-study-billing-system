import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDatabase } from "@/infrastructure/db/connection";
import { applySchema, Store } from "@/infrastructure/db/store";
import { fixedClock } from "@/infrastructure/clock";
import { SimulatedPaymentProcessor } from "@/infrastructure/processor/simulator";
import { hashPassword } from "@/infrastructure/auth/password";
import { newId } from "@/infrastructure/ids";
import type { AppContext } from "@/application/context";
import type { Actor } from "@/domain/types";
import { registerCustomer } from "@/application/customerService";
import { createContract } from "@/application/contractService";

export async function createTestContext(today = "2026-04-15") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "billing-"));
  const db = openDatabase(path.join(dir, "test.sqlite"));
  applySchema(db);
  const store = new Store(db);
  const operatorHash = await hashPassword("operator-pass");
  const managerHash = await hashPassword("manager-pass");
  store.insertUser({
    id: "user-operator",
    username: "operator",
    display_name: "Operator",
    role: "OPERATOR",
    password_salt: operatorHash.salt,
    password_hash: operatorHash.hash,
  });
  store.insertUser({
    id: "user-manager",
    username: "manager",
    display_name: "Manager",
    role: "MANAGER",
    password_salt: managerHash.salt,
    password_hash: managerHash.hash,
  });
  const ctx: AppContext = {
    store,
    clock: fixedClock(today),
    processor: new SimulatedPaymentProcessor(),
  };
  const operator: Actor = {
    id: "user-operator",
    username: "operator",
    displayName: "Operator",
    role: "OPERATOR",
  };
  const manager: Actor = {
    id: "user-manager",
    username: "manager",
    displayName: "Manager",
    role: "MANAGER",
  };
  return { ctx, operator, manager, dir };
}

export function seedContract(
  ctx: AppContext,
  operator: Actor,
  overrides?: { reference?: string; amountYen?: string; startDate?: string; endDate?: string },
) {
  const customer = registerCustomer(ctx, operator, {
    reference: overrides?.reference ?? `C-${newId().slice(0, 8)}`,
    name: "Sample Customer",
    email: "sample@example.test",
  });
  const contract = createContract(ctx, operator, {
    customerId: customer.id,
    serviceName: "Monthly service",
    amountYen: overrides?.amountYen ?? "12000",
    startDate: overrides?.startDate ?? "2026-01-01",
    endDate: overrides?.endDate,
  });
  return { customer, contract };
}
