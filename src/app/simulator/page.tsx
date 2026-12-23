import { AppShell } from "../components/AppShell";
import { ActionForm } from "../components/ActionForm";
import { deliverResultAction } from "../actions";
import { requirePageActor } from "../session";
import { formatYen } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function SimulatorPage() {
  const actor = await requirePageActor();
  const requests = getAppContext().store.listCollectionRequestsWithCharge();
  const pending = requests.filter((request) => request.status === "PENDING");
  const completed = requests.filter((request) => request.status !== "PENDING");
  return (
    <AppShell actor={actor}>
      <h1>Simulated payment processor</h1>
      <p className="muted">
        This console stands in for an external processor. It can deliver success, failure, or a repeated result. No money moves.
      </p>
      <section className="panel">
        <h2>Pending requests</h2>
        {pending.length === 0 ? (
          <p className="muted">No pending collection requests.</p>
        ) : (
          pending.map((request) => (
            <div key={request.id} className="panel">
              <p>
                {request.customer_name_snapshot} · {request.service_name_snapshot} · {request.billing_period} ·{" "}
                {formatYen(request.amount_minor)}
              </p>
              <p className="muted">Request {request.id}</p>
              <ActionForm action={deliverResultAction} submitLabel="Deliver success">
                <input type="hidden" name="requestId" value={request.id} />
                <input type="hidden" name="outcome" value="SUCCESS" />
              </ActionForm>
              <ActionForm action={deliverResultAction} submitLabel="Deliver failure">
                <input type="hidden" name="requestId" value={request.id} />
                <input type="hidden" name="outcome" value="FAILURE" />
                <label>
                  Failure reason
                  <input name="failureReason" defaultValue="Insufficient simulated funds" required />
                </label>
              </ActionForm>
            </div>
          ))
        )}
      </section>
      <section className="panel">
        <h2>Completed results</h2>
        {completed.map((request) => (
          <div key={request.id}>
            <p>
              {request.customer_name_snapshot} · {request.billing_period} · {request.status} · {formatYen(request.amount_minor)}
            </p>
            <p className="muted">
              Request {request.id} · result {request.processor_result_id}
            </p>
            {request.processor_result_id ? (
              <ActionForm action={deliverResultAction} submitLabel="Redeliver same result">
                <input type="hidden" name="requestId" value={request.id} />
                <input type="hidden" name="outcome" value={request.status === "SUCCEEDED" ? "SUCCESS" : "FAILURE"} />
                <input type="hidden" name="failureReason" value={request.failure_reason ?? "Repeated failure"} />
                <input type="hidden" name="processorResultId" value={request.processor_result_id} />
                <input type="hidden" name="repeat" value="yes" />
              </ActionForm>
            ) : null}
          </div>
        ))}
      </section>
    </AppShell>
  );
}
