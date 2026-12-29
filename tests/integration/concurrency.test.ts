import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { openDatabase } from "@/infrastructure/db/connection";
import { applySchema } from "@/infrastructure/db/store";

describe("TP-017 concurrent uniqueness", () => {
  it("allows only one charge for the same contract and period", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "billing-concurrency-"));
    const file = path.join(dir, "test.sqlite");
    const first = openDatabase(file);
    applySchema(first);
    first
      .prepare(
        `INSERT INTO customers (id, reference, name, email, status, created_at, updated_at)
         VALUES ('cust', 'C-1', 'One', 'one@example.test', 'ACTIVE', 't', 't')`,
      )
      .run();
    first
      .prepare(
        `INSERT INTO contracts (id, customer_id, service_name, start_date, end_date, status, current_amount_minor, created_at)
         VALUES ('con', 'cust', 'Plan', '2026-01-01', NULL, 'ACTIVE', 1000, 't')`,
      )
      .run();

    const insert = `
      INSERT INTO charges (
        id, contract_id, customer_id, billing_run_id, billing_period, amount_minor, description,
        billing_state, collection_state, customer_reference_snapshot, customer_name_snapshot,
        service_name_snapshot, version, generated_at, confirmed_at, confirmed_by
      ) VALUES (?, 'con', 'cust', NULL, '2026-04', 1000, 'Plan', 'UNCONFIRMED', 'NOT_COLLECTIBLE', 'C-1', 'One', 'Plan', 1, 't', NULL, NULL)
    `;

    const second = openDatabase(file);
    first.prepare(insert).run("charge-1");
    expect(() => second.prepare(insert).run("charge-2")).toThrow(/UNIQUE/);
    const count = second.prepare("SELECT COUNT(*) AS count FROM charges").get() as { count: number };
    expect(count.count).toBe(1);
    first.close();
    second.close();
  });
});
