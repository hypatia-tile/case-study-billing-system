import { ApplicationError } from "./errors";
import { recordTransition } from "./audit";
import type { AppContext } from "./context";
import { DomainError } from "@/domain/errors";
import type { Actor } from "@/domain/types";
import { newId } from "@/infrastructure/ids";
import { logOperation } from "@/infrastructure/logger";

function requireText(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new DomainError("VALIDATION", `${label} is required.`);
  }
  return trimmed;
}

function requireEmail(value: string): string {
  const email = requireText(value, "Email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new DomainError("VALIDATION", "Email must be a valid address.");
  }
  return email;
}

export function registerCustomer(
  ctx: AppContext,
  actor: Actor,
  input: { reference: string; name: string; email: string },
) {
  const reference = requireText(input.reference, "Customer reference");
  const name = requireText(input.name, "Name");
  const email = requireEmail(input.email);
  if (ctx.store.findCustomerByReference(reference)) {
    throw new ApplicationError("CONFLICT", "Customer reference must be unique.");
  }
  const now = ctx.clock.timestamp();
  const customer = {
    id: newId(),
    reference,
    name,
    email,
    status: "ACTIVE" as const,
    created_at: now,
    updated_at: now,
  };
  ctx.store.transaction(() => {
    ctx.store.insertCustomer(customer);
    recordTransition(ctx, {
      entityType: "customer",
      entityId: customer.id,
      fromState: null,
      toState: "ACTIVE",
      actor: actor.username,
      reason: "registered",
    });
  });
  logOperation({ operation: "registerCustomer", outcome: "success", actorId: actor.id, entityId: customer.id });
  return customer;
}

export function updateCustomer(
  ctx: AppContext,
  actor: Actor,
  input: { id: string; reference: string; name: string; email: string },
) {
  const existing = ctx.store.getCustomer(input.id);
  if (!existing) {
    throw new ApplicationError("NOT_FOUND", "Customer was not found.");
  }
  const reference = requireText(input.reference, "Customer reference");
  const duplicate = ctx.store.findCustomerByReference(reference);
  if (duplicate && duplicate.id !== existing.id) {
    throw new ApplicationError("CONFLICT", "Customer reference must be unique.");
  }
  const updated = {
    ...existing,
    reference,
    name: requireText(input.name, "Name"),
    email: requireEmail(input.email),
    updated_at: ctx.clock.timestamp(),
  };
  ctx.store.transaction(() => {
    ctx.store.updateCustomer(updated);
    recordTransition(ctx, {
      entityType: "customer",
      entityId: updated.id,
      fromState: existing.status,
      toState: updated.status,
      actor: actor.username,
      reason: "details updated",
    });
  });
  logOperation({ operation: "updateCustomer", outcome: "success", actorId: actor.id, entityId: updated.id });
  return updated;
}

export function deactivateCustomer(ctx: AppContext, actor: Actor, customerId: string) {
  const existing = ctx.store.getCustomer(customerId);
  if (!existing) {
    throw new ApplicationError("NOT_FOUND", "Customer was not found.");
  }
  if (existing.status === "INACTIVE") {
    throw new ApplicationError("CONFLICT", "Customer is already inactive.");
  }
  ctx.store.transaction(() => {
    if (ctx.store.countActiveContracts(customerId) > 0) {
      throw new ApplicationError(
        "CONFLICT",
        "Terminate active contracts before deactivating this customer.",
      );
    }
    ctx.store.updateCustomer({
      ...existing,
      status: "INACTIVE",
      updated_at: ctx.clock.timestamp(),
    });
    recordTransition(ctx, {
      entityType: "customer",
      entityId: customerId,
      fromState: "ACTIVE",
      toState: "INACTIVE",
      actor: actor.username,
      reason: "deactivated",
    });
  });
  logOperation({ operation: "deactivateCustomer", outcome: "success", actorId: actor.id, entityId: customerId });
}
