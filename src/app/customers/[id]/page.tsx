import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "../../components/AppShell";
import { ActionForm } from "../../components/ActionForm";
import { deactivateCustomerAction, updateCustomerAction } from "../../actions";
import { requirePageActor } from "../../session";
import { formatYen } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePageActor();
  const { id } = await params;
  const ctx = getAppContext();
  const customer = ctx.store.getCustomer(id);
  if (!customer) {
    notFound();
  }
  const contracts = ctx.store.listContracts(customer.id);
  const charges = ctx.store.listCharges({ customerId: customer.id });
  return (
    <AppShell actor={actor}>
      <h1>{customer.name}</h1>
      <p className="muted">
        {customer.reference} · {customer.status}
      </p>
      <section className="panel">
        <h2>Current details</h2>
        <ActionForm action={updateCustomerAction} submitLabel="Save changes">
          <input type="hidden" name="id" value={customer.id} />
          <div className="row">
            <label>
              Reference
              <input name="reference" defaultValue={customer.reference} required />
            </label>
            <label>
              Name
              <input name="name" defaultValue={customer.name} required />
            </label>
            <label>
              Email
              <input name="email" type="email" defaultValue={customer.email} required />
            </label>
          </div>
        </ActionForm>
      </section>
      {customer.status === "ACTIVE" ? (
        <section className="panel">
          <h2>Deactivate customer</h2>
          <p>Historical contracts and charges remain available after deactivation.</p>
          <ActionForm action={deactivateCustomerAction} submitLabel="Deactivate customer">
            <input type="hidden" name="id" value={customer.id} />
            <label>
              <span>
                <input type="checkbox" name="confirm" value="yes" /> I confirm that active contracts have been terminated.
              </span>
            </label>
          </ActionForm>
        </section>
      ) : null}
      <section className="panel">
        <h2>Contracts</h2>
        <ul>
          {contracts.map((contract) => (
            <li key={contract.id}>
              <Link href={`/contracts/${contract.id}`}>{contract.service_name}</Link> · {contract.status} ·{" "}
              {formatYen(contract.current_amount_minor)}
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h2>Charges</h2>
        <ul>
          {charges.map((charge) => (
            <li key={charge.id}>
              <Link href={`/charges/${charge.id}`}>
                {charge.billing_period} · {charge.service_name_snapshot} · {formatYen(charge.amount_minor)}
              </Link>{" "}
              · {charge.billing_state} / {charge.collection_state}
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
