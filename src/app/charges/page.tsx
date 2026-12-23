import Link from "next/link";
import { AppShell } from "../components/AppShell";
import { requirePageActor } from "../session";
import { formatYen, sumMoney } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function ChargesPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; billingState?: string; collectionState?: string }>;
}) {
  const actor = await requirePageActor();
  const params = await searchParams;
  const charges = getAppContext().store.listCharges({
    period: params.period,
    billingState: params.billingState,
    collectionState: params.collectionState,
  });
  return (
    <AppShell actor={actor}>
      <h1>Charges</h1>
      <section className="panel">
        <form className="row">
          <label>
            Period
            <input name="period" defaultValue={params.period ?? ""} placeholder="YYYY-MM" />
          </label>
          <label>
            Billing state
            <select name="billingState" defaultValue={params.billingState ?? ""}>
              <option value="">All</option>
              <option value="UNCONFIRMED">Unconfirmed</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </label>
          <label>
            Collection state
            <select name="collectionState" defaultValue={params.collectionState ?? ""}>
              <option value="">All</option>
              <option value="OUTSTANDING">Outstanding</option>
              <option value="COLLECTION_PENDING">Pending</option>
              <option value="COLLECTED">Collected</option>
              <option value="NOT_COLLECTIBLE">Not collectible</option>
            </select>
          </label>
          <button type="submit">Filter</button>
        </form>
      </section>
      <section className="panel">
        <p>
          Filtered total: {formatYen(sumMoney(charges.map((charge) => charge.amount_minor)))}
        </p>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>Customer snapshot</th>
              <th>Service snapshot</th>
              <th>Amount</th>
              <th>Billing</th>
              <th>Collection</th>
            </tr>
          </thead>
          <tbody>
            {charges.map((charge) => (
              <tr key={charge.id}>
                <td>{charge.billing_period}</td>
                <td>
                  <Link href={`/charges/${charge.id}`}>{charge.customer_name_snapshot}</Link>
                </td>
                <td>{charge.service_name_snapshot}</td>
                <td>{formatYen(charge.amount_minor)}</td>
                <td>{charge.billing_state}</td>
                <td>{charge.collection_state}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
