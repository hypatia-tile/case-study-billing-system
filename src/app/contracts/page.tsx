import Link from "next/link";
import { AppShell } from "../components/AppShell";
import { ActionForm } from "../components/ActionForm";
import { createContractAction } from "../actions";
import { requirePageActor } from "../session";
import { formatYen } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function ContractsPage() {
  const actor = await requirePageActor();
  const ctx = getAppContext();
  const customers = ctx.store.listCustomers("", "ACTIVE");
  const contracts = ctx.store.listContracts();
  return (
    <AppShell actor={actor}>
      <h1>Contracts</h1>
      <section className="panel">
        <h2>Create contract</h2>
        <ActionForm action={createContractAction} submitLabel="Create contract">
          <div className="row">
            <label>
              Customer
              <select name="customerId" required>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.reference} · {customer.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Service name
              <input name="serviceName" required />
            </label>
            <label>
              Recurring amount (yen)
              <input name="amountYen" inputMode="numeric" required />
            </label>
            <label>
              Start date
              <input name="startDate" type="date" required />
            </label>
            <label>
              End date
              <input name="endDate" type="date" />
            </label>
          </div>
        </ActionForm>
      </section>
      <section className="panel">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Service</th>
              <th>Amount</th>
              <th>Period</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((contract) => (
              <tr key={contract.id}>
                <td>
                  {contract.customer_reference} · {contract.customer_name}
                </td>
                <td>
                  <Link href={`/contracts/${contract.id}`}>{contract.service_name}</Link>
                </td>
                <td>{formatYen(contract.current_amount_minor)}</td>
                <td>
                  {contract.start_date} to {contract.end_date ?? "open"}
                </td>
                <td>
                  <span className="badge">{contract.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
