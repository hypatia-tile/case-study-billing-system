import Link from "next/link";
import { AppShell } from "../components/AppShell";
import { ActionForm } from "../components/ActionForm";
import { confirmChargesAction, generateChargesAction } from "../actions";
import { requirePageActor } from "../session";
import { listMissingEligibleContracts } from "@/application/billingService";
import { currentPeriod } from "@/domain/billingPeriod";
import { formatYen, sumMoney } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const actor = await requirePageActor();
  const ctx = getAppContext();
  const params = await searchParams;
  const period = params.period || currentPeriod(ctx.clock.today());
  const charges = ctx.store.listCharges({ period });
  const missing = listMissingEligibleContracts(ctx, period);
  const unconfirmed = charges.filter((charge) => charge.billing_state === "UNCONFIRMED");
  return (
    <AppShell actor={actor}>
      <h1>Billing review</h1>
      <section className="panel">
        <form className="row">
          <label>
            Billing period
            <input name="period" defaultValue={period} placeholder="YYYY-MM" />
          </label>
          <button type="submit">Open period</button>
        </form>
      </section>
      <section className="panel">
        <h2>Generate charges</h2>
        <ActionForm action={generateChargesAction} submitLabel="Generate charges">
          <input type="hidden" name="period" value={period} />
          <p>Generation creates unconfirmed charges and skips contracts that already have a charge for {period}.</p>
        </ActionForm>
      </section>
      <section className="panel">
        <h2>Eligible contracts without a charge</h2>
        {missing.length === 0 ? (
          <p className="muted">No missing eligible charges for this period.</p>
        ) : (
          <ul>
            {missing.map((contract) => (
              <li key={contract.id}>
                {contract.customer_name} · {contract.service_name}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="panel">
        <h2>Charges for {period}</h2>
        <p>
          Total shown: {formatYen(sumMoney(charges.map((charge) => charge.amount_minor)))} across {charges.length} charge(s).
        </p>
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Service</th>
              <th>Amount</th>
              <th>Billing</th>
              <th>Collection</th>
            </tr>
          </thead>
          <tbody>
            {charges.map((charge) => (
              <tr key={charge.id}>
                <td>{charge.customer_name_snapshot}</td>
                <td>
                  <Link href={`/charges/${charge.id}`}>{charge.service_name_snapshot}</Link>
                </td>
                <td>{formatYen(charge.amount_minor)}</td>
                <td>{charge.billing_state}</td>
                <td>{charge.collection_state}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {actor.role === "MANAGER" ? (
        <section className="panel">
          <h2>Confirm reviewed charges</h2>
          {unconfirmed.length === 0 ? (
            <p className="muted">No unconfirmed charges in this period.</p>
          ) : (
            <ActionForm action={confirmChargesAction} submitLabel="Confirm selected charges">
              {unconfirmed.map((charge) => (
                <p key={charge.id}>
                  <label>
                    <span>
                      <input type="checkbox" name="chargeId" value={charge.id} /> {charge.customer_name_snapshot} ·{" "}
                      {formatYen(charge.amount_minor)}
                    </span>
                  </label>
                </p>
              ))}
              <label>
                <span>
                  <input type="checkbox" name="confirm" value="yes" /> I have reviewed the selected amounts.
                </span>
              </label>
            </ActionForm>
          )}
        </section>
      ) : (
        <p className="muted">A manager must confirm charges before they can be collected.</p>
      )}
    </AppShell>
  );
}
