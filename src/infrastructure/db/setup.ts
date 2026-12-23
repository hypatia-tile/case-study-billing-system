import { openDatabase } from "./connection";
import { applySchema, Store } from "./store";
import { hashPassword } from "../auth/password";
import { newId } from "../ids";

async function main() {
  const db = openDatabase();
  applySchema(db);
  const store = new Store(db);

  const users = [
    {
      username: "operator",
      displayName: "Billing Operator",
      role: "OPERATOR" as const,
      password: "operator-pass",
    },
    {
      username: "manager",
      displayName: "Billing Manager",
      role: "MANAGER" as const,
      password: "manager-pass",
    },
  ];

  for (const user of users) {
    if (store.findUserByUsername(user.username)) {
      continue;
    }
    const hashed = await hashPassword(user.password);
    store.insertUser({
      id: newId(),
      username: user.username,
      display_name: user.displayName,
      role: user.role,
      password_salt: hashed.salt,
      password_hash: hashed.hash,
    });
  }

  if (store.listCustomers("", "").length === 0) {
    const now = new Date().toISOString();
    const customers = [
      { reference: "C-1001", name: "Aoba Language School", email: "billing@aoba.example" },
      { reference: "C-1002", name: "North Pier Fitness", email: "accounts@northpier.example" },
      { reference: "C-1003", name: "Harbor Study Club", email: "office@harbor.example" },
    ];
    for (const customer of customers) {
      const customerId = newId();
      store.insertCustomer({
        id: customerId,
        reference: customer.reference,
        name: customer.name,
        email: customer.email,
        status: "ACTIVE",
        created_at: now,
        updated_at: now,
      });
      const contractId = newId();
      const amount = customer.reference === "C-1002" ? 8800 : 12000;
      store.insertContract({
        id: contractId,
        customer_id: customerId,
        service_name: customer.reference === "C-1002" ? "Monthly membership" : "Tuition plan",
        start_date: "2026-01-01",
        end_date: null,
        status: "ACTIVE",
        current_amount_minor: amount,
        created_at: now,
      });
      store.insertRevision({
        id: newId(),
        contract_id: contractId,
        amount_minor: amount,
        effective_from: "2026-01-01",
        recorded_at: now,
      });
    }
  }

  console.info("Database initialized.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
