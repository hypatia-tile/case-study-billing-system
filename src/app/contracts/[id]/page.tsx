import { notFound } from "next/navigation";
import { AppShell } from "../../components/AppShell";
import { ActionForm } from "../../components/ActionForm";
import { reviseAmountAction, terminateContractAction } from "../../actions";
import { requirePageActor } from "../../session";
import { formatYen } from "@/domain/money";
import { getAppContext } from "@/infrastructure/runtime";

export default async function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePageActor();
  const { id } = await params;
  const ctx = getAppContext();
  const contract = ctx.store.getContract(id);
  if (!contract) {
    notFound();
  }
  const customer = ctx.store.getCustomer(contract.customer_id);
  const revisions = ctx.store.listRevisions(contract.id);
  return (
    <AppShell actor={actor}>
      <h1>{contract.service_name}</h1>
      <p className="muted">
        {customer?.name} · {contract.status} · current amount {formatYen(contract.current_amount_minor)}
      </p>
      <section className="panel">
        <h2>Amount history</h2>
        <p className="muted">A revision applies from its effective date. Existing charges keep their snapshotted amounts.</p>
        <table>
          <thead>
            <tr>
              <th>Effective from</th>
              <th>Amount</th>
              <th>Recorded</th>
            </tr>
          </thead>
          <tbody>
            {revisions.map((revision) => (
              <tr key={revision.id}>
                <td>{revision.effective_from}</td>
                <td>{formatYen(revision.amount_minor)}</td>
                <td>{revision.recorded_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {contract.status === "ACTIVE" ? (
        <>
          <section className="panel">
            <h2>Change recurring amount</h2>
            <ActionForm action={reviseAmountAction} submitLabel="Record amount change">
              <input type="hidden" name="contractId" value={contract.id} />
              <div className="row">
                <label>
                  New amount (yen)
                  <input name="amountYen" inputMode="numeric" required />
                </label>
                <label>
                  Effective from
                  <input name="effectiveFrom" type="date" required />
                </label>
              </div>
            </ActionForm>
          </section>
          <section className="panel">
            <h2>Terminate contract</h2>
            <ActionForm action={terminateContractAction} submitLabel="Terminate contract">
              <input type="hidden" name="contractId" value={contract.id} />
              <label>
                Termination date
                <input name="endDate" type="date" required />
              </label>
              <p>
                <label>
                  <span>
                    <input type="checkbox" name="confirm" value="yes" /> I confirm that future periods after this date should not be billed.
                  </span>
                </label>
              </p>
            </ActionForm>
          </section>
        </>
      ) : null}
    </AppShell>
  );
}
