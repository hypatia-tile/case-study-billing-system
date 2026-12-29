import Link from "next/link";
import { AppShell } from "../components/AppShell";
import { requirePageActor } from "../session";
import { collectionSummary } from "@/application/collectionService";
import { formatYen } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const actor = await requirePageActor();
  const params = await searchParams;
  const ctx = getAppContext();
  const summary = collectionSummary(ctx, params.period);
  const outstanding = ctx.store.listCharges({
    period: params.period,
    collectionState: "OUTSTANDING",
  });
  const pending = ctx.store.listCharges({
    period: params.period,
    collectionState: "COLLECTION_PENDING",
  });
  const failed = ctx.store.listCollectionRequestsWithCharge().filter((request) => request.status === "FAILED");
  return (
    <AppShell actor={actor}>
      <h1>Collections</h1>
      <section className="panel">
        <form className="row">
          <label>
            Period
            <input name="period" defaultValue={params.period ?? ""} placeholder="YYYY-MM or blank for all" />
          </label>
          <button type="submit">Summarize</button>
        </form>
      </section>
      <div className="stats">
        <div className="panel stat">
          Confirmed
          <strong>{formatYen(summary.confirmedAmount)}</strong>
        </div>
        <div className="panel stat">
          Collected
          <strong>{formatYen(summary.collectedAmount)}</strong>
        </div>
        <div className="panel stat">
          Outstanding
          <strong>{formatYen(summary.outstandingAmount)}</strong>
        </div>
        <div className="panel stat">
          Failed attempts
          <strong>{summary.failedCount}</strong>
        </div>
      </div>
      <section className="panel">
        <h2>Outstanding obligations</h2>
        <ChargeList charges={outstanding} />
      </section>
      <section className="panel">
        <h2>Awaiting processor result</h2>
        <ChargeList charges={pending} />
      </section>
      <section className="panel">
        <h2>Failed collection attempts</h2>
        {failed.length === 0 ? (
          <p className="muted">No failed attempts.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Charge</th>
                <th>Reason</th>
                <th>Completed</th>
              </tr>
            </thead>
            <tbody>
              {failed.map((request) => (
                <tr key={request.id}>
                  <td>
                    <Link href={`/charges/${request.charge_id}`}>
                      {request.customer_name_snapshot} · {request.billing_period}
                    </Link>
                  </td>
                  <td>{request.failure_reason}</td>
                  <td>{request.completed_at?.replace("T", " ").replace(".000Z", " UTC") ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </AppShell>
  );
}

function ChargeList({
  charges,
}: {
  charges: Array<{ id: string; customer_name_snapshot: string; billing_period: string; amount_minor: number }>;
}) {
  if (charges.length === 0) {
    return <p className="muted">None.</p>;
  }
  return (
    <ul>
      {charges.map((charge) => (
        <li key={charge.id}>
          <Link href={`/charges/${charge.id}`}>
            {charge.customer_name_snapshot} · {charge.billing_period} · {formatYen(charge.amount_minor)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
