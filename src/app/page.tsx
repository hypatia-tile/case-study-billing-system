import Link from "next/link";
import { AppShell } from "./components/AppShell";
import { requirePageActor } from "./session";
import { collectionSummary } from "@/application/collectionService";
import { currentPeriod } from "@/domain/billingPeriod";
import { formatYen } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function HomePage() {
  const actor = await requirePageActor();
  const ctx = getAppContext();
  const period = currentPeriod(ctx.clock.today());
  const periodSummary = collectionSummary(ctx, period);
  const allSummary = collectionSummary(ctx);
  const outstanding = ctx.store.listCharges({ collectionState: "OUTSTANDING" });
  return (
    <AppShell actor={actor}>
      <h1>Overview</h1>
      <p className="muted">
        Amounts are Japanese yen. The first row is the current calendar period {period}. The second row covers every period.
      </p>
      <div className="stats">
        <div className="panel stat">
          Confirmed this period
          <strong>{formatYen(periodSummary.confirmedAmount)}</strong>
        </div>
        <div className="panel stat">
          Collected this period
          <strong>{formatYen(periodSummary.collectedAmount)}</strong>
        </div>
        <div className="panel stat">
          Outstanding this period
          <strong>{formatYen(periodSummary.outstandingAmount)}</strong>
        </div>
        <div className="panel stat">
          All outstanding
          <strong>{formatYen(allSummary.outstandingAmount)}</strong>
        </div>
        <div className="panel stat">
          All collected
          <strong>{formatYen(allSummary.collectedAmount)}</strong>
        </div>
        <div className="panel stat">
          Failed collection attempts
          <strong>{allSummary.failedCount}</strong>
        </div>
      </div>
      <section className="panel">
        <h2>Outstanding charges</h2>
        {outstanding.length === 0 ? (
          <p className="muted">No outstanding confirmed charges.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Period</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {outstanding.map((charge) => (
                <tr key={charge.id}>
                  <td>{charge.customer_name_snapshot}</td>
                  <td>{charge.billing_period}</td>
                  <td>{formatYen(charge.amount_minor)}</td>
                  <td>
                    <Link href={`/charges/${charge.id}`}>Open</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </AppShell>
  );
}
