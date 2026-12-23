export function logOperation(entry: {
  operation: string;
  outcome: "success" | "failure";
  actorId?: string;
  entityId?: string;
  detail?: string;
}): void {
  const payload = {
    time: new Date().toISOString(),
    operation: entry.operation,
    outcome: entry.outcome,
    actorId: entry.actorId,
    entityId: entry.entityId,
    detail: entry.detail,
  };
  console.info(JSON.stringify(payload));
}
