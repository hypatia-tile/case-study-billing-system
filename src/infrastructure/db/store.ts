import fs from "node:fs";
import path from "node:path";
import type { SqliteDatabase } from "./connection";
import type {
  BillingState,
  CollectionRequestStatus,
  CollectionState,
  ContractStatus,
  CustomerStatus,
  Role,
} from "@/domain/types";

export type UserRow = {
  id: string;
  username: string;
  display_name: string;
  role: Role;
  password_salt: string;
  password_hash: string;
};

export type CustomerRow = {
  id: string;
  reference: string;
  name: string;
  email: string;
  status: CustomerStatus;
  created_at: string;
  updated_at: string;
};

export type ContractRow = {
  id: string;
  customer_id: string;
  service_name: string;
  start_date: string;
  end_date: string | null;
  status: ContractStatus;
  current_amount_minor: number;
  created_at: string;
};

export type RevisionRow = {
  id: string;
  contract_id: string;
  amount_minor: number;
  effective_from: string;
  recorded_at: string;
};

export type ChargeRow = {
  id: string;
  contract_id: string;
  customer_id: string;
  billing_run_id: string | null;
  billing_period: string;
  amount_minor: number;
  description: string;
  billing_state: BillingState;
  collection_state: CollectionState;
  customer_reference_snapshot: string;
  customer_name_snapshot: string;
  service_name_snapshot: string;
  version: number;
  generated_at: string;
  confirmed_at: string | null;
  confirmed_by: string | null;
};

export type CollectionRequestRow = {
  id: string;
  charge_id: string;
  status: CollectionRequestStatus;
  amount_minor: number;
  submitted_at: string;
  submitted_by: string;
  failure_reason: string | null;
  processor_result_id: string | null;
  completed_at: string | null;
  version: number;
};

export type TransitionRow = {
  id: string;
  entity_type: string;
  entity_id: string;
  from_state: string | null;
  to_state: string;
  actor: string;
  occurred_at: string;
  reason: string | null;
};

export function applySchema(db: SqliteDatabase): void {
  const schema = fs.readFileSync(path.join(process.cwd(), "src/infrastructure/db/schema.sql"), "utf8");
  db.exec(schema);
}

export class Store {
  constructor(readonly db: SqliteDatabase) {}

  transaction<T>(work: () => T): T {
    return this.db.transaction(work)();
  }

  findUserByUsername(username: string): UserRow | undefined {
    return this.db.prepare("SELECT * FROM users WHERE username = ?").get(username) as UserRow | undefined;
  }

  insertUser(row: UserRow): void {
    this.db
      .prepare(
        `INSERT INTO users (id, username, display_name, role, password_salt, password_hash)
         VALUES (@id, @username, @display_name, @role, @password_salt, @password_hash)`,
      )
      .run(row);
  }

  listCustomers(query: string, status: string): CustomerRow[] {
    const like = `%${query.trim()}%`;
    return this.db
      .prepare(
        `SELECT * FROM customers
         WHERE (@status = '' OR status = @status)
           AND (@query = '' OR reference LIKE @like OR name LIKE @like OR email LIKE @like)
         ORDER BY name`,
      )
      .all({ status, query: query.trim(), like }) as CustomerRow[];
  }

  getCustomer(id: string): CustomerRow | undefined {
    return this.db.prepare("SELECT * FROM customers WHERE id = ?").get(id) as CustomerRow | undefined;
  }

  findCustomerByReference(reference: string): CustomerRow | undefined {
    return this.db.prepare("SELECT * FROM customers WHERE reference = ?").get(reference) as
      | CustomerRow
      | undefined;
  }

  insertCustomer(row: CustomerRow): void {
    this.db
      .prepare(
        `INSERT INTO customers (id, reference, name, email, status, created_at, updated_at)
         VALUES (@id, @reference, @name, @email, @status, @created_at, @updated_at)`,
      )
      .run(row);
  }

  updateCustomer(row: CustomerRow): void {
    this.db
      .prepare(
        `UPDATE customers
         SET reference = @reference, name = @name, email = @email, status = @status, updated_at = @updated_at
         WHERE id = @id`,
      )
      .run(row);
  }

  countActiveContracts(customerId: string): number {
    const row = this.db
      .prepare("SELECT COUNT(*) AS count FROM contracts WHERE customer_id = ? AND status = 'ACTIVE'")
      .get(customerId) as { count: number };
    return row.count;
  }

  listContracts(customerId?: string): Array<ContractRow & { customer_name: string; customer_reference: string }> {
    return this.db
      .prepare(
        `SELECT contracts.*, customers.name AS customer_name, customers.reference AS customer_reference
         FROM contracts
         JOIN customers ON customers.id = contracts.customer_id
         WHERE (@customerId = '' OR contracts.customer_id = @customerId)
         ORDER BY customers.name, contracts.service_name`,
      )
      .all({ customerId: customerId ?? "" }) as Array<
      ContractRow & { customer_name: string; customer_reference: string }
    >;
  }

  getContract(id: string): ContractRow | undefined {
    return this.db.prepare("SELECT * FROM contracts WHERE id = ?").get(id) as ContractRow | undefined;
  }

  insertContract(row: ContractRow): void {
    this.db
      .prepare(
        `INSERT INTO contracts
         (id, customer_id, service_name, start_date, end_date, status, current_amount_minor, created_at)
         VALUES (@id, @customer_id, @service_name, @start_date, @end_date, @status, @current_amount_minor, @created_at)`,
      )
      .run(row);
  }

  updateContract(row: ContractRow): void {
    this.db
      .prepare(
        `UPDATE contracts
         SET service_name = @service_name, start_date = @start_date, end_date = @end_date,
             status = @status, current_amount_minor = @current_amount_minor
         WHERE id = @id`,
      )
      .run(row);
  }

  listRevisions(contractId: string): RevisionRow[] {
    return this.db
      .prepare("SELECT * FROM contract_amount_revisions WHERE contract_id = ? ORDER BY effective_from, recorded_at")
      .all(contractId) as RevisionRow[];
  }

  insertRevision(row: RevisionRow): void {
    this.db
      .prepare(
        `INSERT INTO contract_amount_revisions (id, contract_id, amount_minor, effective_from, recorded_at)
         VALUES (@id, @contract_id, @amount_minor, @effective_from, @recorded_at)`,
      )
      .run(row);
  }

  insertBillingRun(row: {
    id: string;
    billing_period: string;
    requested_by: string;
    requested_at: string;
    created_count: number;
    skipped_count: number;
  }): void {
    this.db
      .prepare(
        `INSERT INTO billing_runs (id, billing_period, requested_by, requested_at, created_count, skipped_count)
         VALUES (@id, @billing_period, @requested_by, @requested_at, @created_count, @skipped_count)`,
      )
      .run(row);
  }

  updateBillingRunCounts(id: string, createdCount: number, skippedCount: number): void {
    this.db
      .prepare("UPDATE billing_runs SET created_count = ?, skipped_count = ? WHERE id = ?")
      .run(createdCount, skippedCount, id);
  }

  listBillingRuns(period: string) {
    return this.db
      .prepare("SELECT * FROM billing_runs WHERE billing_period = ? ORDER BY requested_at DESC")
      .all(period);
  }

  findChargeByContractPeriod(contractId: string, period: string): ChargeRow | undefined {
    return this.db
      .prepare("SELECT * FROM charges WHERE contract_id = ? AND billing_period = ?")
      .get(contractId, period) as ChargeRow | undefined;
  }

  getCharge(id: string): ChargeRow | undefined {
    return this.db.prepare("SELECT * FROM charges WHERE id = ?").get(id) as ChargeRow | undefined;
  }

  insertCharge(row: ChargeRow): void {
    this.db
      .prepare(
        `INSERT INTO charges (
           id, contract_id, customer_id, billing_run_id, billing_period, amount_minor, description,
           billing_state, collection_state, customer_reference_snapshot, customer_name_snapshot,
           service_name_snapshot, version, generated_at, confirmed_at, confirmed_by
         ) VALUES (
           @id, @contract_id, @customer_id, @billing_run_id, @billing_period, @amount_minor, @description,
           @billing_state, @collection_state, @customer_reference_snapshot, @customer_name_snapshot,
           @service_name_snapshot, @version, @generated_at, @confirmed_at, @confirmed_by
         )`,
      )
      .run(row);
  }

  updateCharge(row: ChargeRow, expectedVersion: number): number {
    const result = this.db
      .prepare(
        `UPDATE charges SET
           amount_minor = @amount_minor,
           description = @description,
           billing_state = @billing_state,
           collection_state = @collection_state,
           version = @version,
           confirmed_at = @confirmed_at,
           confirmed_by = @confirmed_by
         WHERE id = @id AND version = @expectedVersion`,
      )
      .run({ ...row, expectedVersion });
    return result.changes;
  }

  listCharges(filters: {
    period?: string;
    customerId?: string;
    billingState?: string;
    collectionState?: string;
  }): ChargeRow[] {
    return this.db
      .prepare(
        `SELECT * FROM charges
         WHERE (@period = '' OR billing_period = @period)
           AND (@customerId = '' OR customer_id = @customerId)
           AND (@billingState = '' OR billing_state = @billingState)
           AND (@collectionState = '' OR collection_state = @collectionState)
         ORDER BY billing_period DESC, customer_name_snapshot, service_name_snapshot`,
      )
      .all({
        period: filters.period ?? "",
        customerId: filters.customerId ?? "",
        billingState: filters.billingState ?? "",
        collectionState: filters.collectionState ?? "",
      }) as ChargeRow[];
  }

  listContractsForGeneration(): Array<
    ContractRow & { customer_status: CustomerStatus; customer_name: string; customer_reference: string }
  > {
    return this.db
      .prepare(
        `SELECT contracts.*, customers.status AS customer_status, customers.name AS customer_name,
                customers.reference AS customer_reference
         FROM contracts
         JOIN customers ON customers.id = contracts.customer_id
         ORDER BY customers.name, contracts.service_name`,
      )
      .all() as Array<
      ContractRow & { customer_status: CustomerStatus; customer_name: string; customer_reference: string }
    >;
  }

  insertCollectionRequest(row: CollectionRequestRow): void {
    this.db
      .prepare(
        `INSERT INTO collection_requests (
           id, charge_id, status, amount_minor, submitted_at, submitted_by,
           failure_reason, processor_result_id, completed_at, version
         ) VALUES (
           @id, @charge_id, @status, @amount_minor, @submitted_at, @submitted_by,
           @failure_reason, @processor_result_id, @completed_at, @version
         )`,
      )
      .run(row);
  }

  getCollectionRequest(id: string): CollectionRequestRow | undefined {
    return this.db.prepare("SELECT * FROM collection_requests WHERE id = ?").get(id) as
      | CollectionRequestRow
      | undefined;
  }

  listCollectionRequests(chargeId?: string): CollectionRequestRow[] {
    if (chargeId) {
      return this.db
        .prepare("SELECT * FROM collection_requests WHERE charge_id = ? ORDER BY submitted_at")
        .all(chargeId) as CollectionRequestRow[];
    }
    return this.db
      .prepare("SELECT * FROM collection_requests ORDER BY submitted_at DESC")
      .all() as CollectionRequestRow[];
  }

  listCollectionRequestsWithCharge(): Array<
    CollectionRequestRow & {
      customer_name_snapshot: string;
      service_name_snapshot: string;
      billing_period: string;
    }
  > {
    return this.db
      .prepare(
        `SELECT collection_requests.*, charges.customer_name_snapshot, charges.service_name_snapshot, charges.billing_period
         FROM collection_requests
         JOIN charges ON charges.id = collection_requests.charge_id
         ORDER BY collection_requests.submitted_at DESC`,
      )
      .all() as Array<
      CollectionRequestRow & {
        customer_name_snapshot: string;
        service_name_snapshot: string;
        billing_period: string;
      }
    >;
  }

  updateCollectionRequest(row: CollectionRequestRow, expectedVersion: number): number {
    const result = this.db
      .prepare(
        `UPDATE collection_requests SET
           status = @status,
           failure_reason = @failure_reason,
           processor_result_id = @processor_result_id,
           completed_at = @completed_at,
           version = @version
         WHERE id = @id AND version = @expectedVersion`,
      )
      .run({ ...row, expectedVersion });
    return result.changes;
  }

  findProcessedResult(processorResultId: string): { processor_result_id: string } | undefined {
    return this.db
      .prepare("SELECT processor_result_id FROM processed_results WHERE processor_result_id = ?")
      .get(processorResultId) as { processor_result_id: string } | undefined;
  }

  insertProcessedResult(processorResultId: string, requestId: string, processedAt: string): void {
    this.db
      .prepare(
        `INSERT INTO processed_results (processor_result_id, collection_request_id, processed_at)
         VALUES (?, ?, ?)`,
      )
      .run(processorResultId, requestId, processedAt);
  }

  insertTransition(row: TransitionRow): void {
    this.db
      .prepare(
        `INSERT INTO state_transitions
         (id, entity_type, entity_id, from_state, to_state, actor, occurred_at, reason)
         VALUES (@id, @entity_type, @entity_id, @from_state, @to_state, @actor, @occurred_at, @reason)`,
      )
      .run(row);
  }

  listTransitions(entityType: string, entityId: string): TransitionRow[] {
    return this.db
      .prepare(
        `SELECT * FROM state_transitions
         WHERE entity_type = ? AND entity_id = ?
         ORDER BY occurred_at, id`,
      )
      .all(entityType, entityId) as TransitionRow[];
  }
}
