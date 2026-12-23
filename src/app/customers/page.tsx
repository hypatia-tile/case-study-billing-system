import Link from "next/link";
import { AppShell } from "../components/AppShell";
import { ActionForm } from "../components/ActionForm";
import { registerCustomerAction } from "../actions";
import { requirePageActor } from "../session";
import { getAppContext } from "@/infrastructure/runtime";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const actor = await requirePageActor();
  const params = await searchParams;
  const customers = getAppContext().store.listCustomers(params.q ?? "", params.status ?? "");
  return (
    <AppShell actor={actor}>
      <h1>Customers</h1>
      <section className="panel">
        <form className="row">
          <label>
            Search
            <input name="q" defaultValue={params.q ?? ""} placeholder="Reference, name, or email" />
          </label>
          <label>
            Status
            <select name="status" defaultValue={params.status ?? ""}>
              <option value="">All</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
          <button type="submit">Filter</button>
        </form>
      </section>
      <section className="panel">
        <h2>Register customer</h2>
        <ActionForm action={registerCustomerAction} submitLabel="Register">
          <div className="row">
            <label>
              Reference
              <input name="reference" required />
            </label>
            <label>
              Name
              <input name="name" required />
            </label>
            <label>
              Email
              <input name="email" type="email" required />
            </label>
          </div>
        </ActionForm>
      </section>
      <section className="panel">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td>
                  <Link href={`/customers/${customer.id}`}>{customer.reference}</Link>
                </td>
                <td>{customer.name}</td>
                <td>{customer.email}</td>
                <td>
                  <span className="badge">{customer.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
