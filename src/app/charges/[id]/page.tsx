import { notFound } from "next/navigation";
import { AppShell } from "../../components/AppShell";
import { ActionForm } from "../../components/ActionForm";
import {
  cancelChargeAction,
  confirmChargesAction,
  modifyChargeAction,
  submitCollectionAction,
} from "../../actions";
import { requirePageActor } from "../../session";
import { formatYen } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function ChargeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePageActor();
  const { id } = await params;
  const ctx = getAppContext();
  const charge = ctx.store.getCharge(id);
  if (!charge) {
    notFound();
  }
  const requests = ctx.store.listCollectionRequests(charge.id);
  const history = ctx.store.listTransitions("charge", charge.id);
  return (
    <AppShell actor={actor}>
      <h1>Charge {charge.billing_period}</h1>
      <section className="panel">
        <p>
          Snapshot customer: {charge.customer_name_snapshot} ({charge.customer_reference_snapshot})
        </p>
        <p>Snapshot service: {charge.service_name_snapshot}</p>
        <p>Amount: {formatYen(charge.amount_minor)}</p>
        <p>
          Billing state: {charge.billing_state} · Collection state: {charge.collection_state}
        </p>
        <p className="muted">These snapshot values do not change when current customer or contract data is edited.</p>
      </section>
      {charge.billing_state === "UNCONFIRMED" ? (
        <>
          <section className="panel">
            <h2>Modify unconfirmed charge</h2>
            <ActionForm action={modifyChargeAction} submitLabel="Save charge">
              <input type="hidden" name="chargeId" value={charge.id} />
              <div className="row">
                <label>
                  Amount (yen)
                  <input name="amountYen" defaultValue={String(charge.amount_minor)} required />
                </label>
                <label>
                  Description
                  <input name="description" defaultValue={charge.description} required />
                </label>
              </div>
            </ActionForm>
          </section>
          <section className="panel">
            <h2>Cancel charge</h2>
            <ActionForm action={cancelChargeAction} submitLabel="Cancel charge">
              <input type="hidden" name="chargeId" value={charge.id} />
              <label>
                <span>
                  <input type="checkbox" name="confirm" value="yes" /> I confirm that this unconfirmed charge should be cancelled.
                </span>
              </label>
            </ActionForm>
          </section>
          {actor.role === "MANAGER" ? (
            <section className="panel">
              <h2>Confirm charge</h2>
              <ActionForm action={confirmChargesAction} submitLabel="Confirm charge">
                <input type="hidden" name="chargeId" value={charge.id} />
                <label>
                  <span>
                    <input type="checkbox" name="confirm" value="yes" /> I have reviewed this amount.
                  </span>
                </label>
              </ActionForm>
            </section>
          ) : null}
        </>
      ) : null}
      {charge.billing_state === "CONFIRMED" && charge.collection_state === "OUTSTANDING" ? (
        <section className="panel">
          <h2>Submit for collection</h2>
          <ActionForm action={submitCollectionAction} submitLabel="Submit collection request">
            <input type="hidden" name="chargeId" value={charge.id} />
            <label>
              <span>
                <input type="checkbox" name="confirm" value="yes" /> I confirm submission of {formatYen(charge.amount_minor)} to the simulated processor.
              </span>
            </label>
          </ActionForm>
        </section>
      ) : null}
      <section className="panel">
        <h2>Collection attempts</h2>
        {requests.length === 0 ? (
          <p className="muted">No collection requests yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Submitted</th>
                <th>Status</th>
                <th>Failure reason</th>
                <th>Result id</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>{request.submitted_at}</td>
                  <td>{request.status}</td>
                  <td>{request.failure_reason ?? "—"}</td>
                  <td>{request.processor_result_id ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="panel">
        <h2>History</h2>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>From</th>
              <th>To</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {history.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.occurred_at}</td>
                <td>{entry.actor}</td>
                <td>{entry.from_state ?? "—"}</td>
                <td>{entry.to_state}</td>
                <td>{entry.reason ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
