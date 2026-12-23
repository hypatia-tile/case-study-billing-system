import type { AppContext } from "./context";
import { newId } from "@/infrastructure/ids";

export function recordTransition(
  ctx: AppContext,
  entry: {
    entityType: string;
    entityId: string;
    fromState: string | null;
    toState: string;
    actor: string;
    reason?: string;
  },
): void {
  ctx.store.insertTransition({
    id: newId(),
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    from_state: entry.fromState,
    to_state: entry.toState,
    actor: entry.actor,
    occurred_at: ctx.clock.timestamp(),
    reason: entry.reason ?? null,
  });
}
