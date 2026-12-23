import { ApplicationError } from "./errors";
import type { AppContext } from "./context";
import { verifyPassword } from "@/infrastructure/auth/password";
import type { Actor } from "@/domain/types";
import { logOperation } from "@/infrastructure/logger";

export async function signIn(ctx: AppContext, username: string, password: string): Promise<Actor> {
  const user = ctx.store.findUserByUsername(username.trim());
  if (!user) {
    logOperation({ operation: "signIn", outcome: "failure", detail: "unknown user" });
    throw new ApplicationError("UNAUTHENTICATED", "Username or password is incorrect.");
  }
  const valid = await verifyPassword(password, user.password_salt, user.password_hash);
  if (!valid) {
    logOperation({ operation: "signIn", outcome: "failure", actorId: user.id, detail: "invalid password" });
    throw new ApplicationError("UNAUTHENTICATED", "Username or password is incorrect.");
  }
  logOperation({ operation: "signIn", outcome: "success", actorId: user.id });
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    role: user.role,
  };
}

export function requireActor(actor: Actor | null): Actor {
  if (!actor) {
    throw new ApplicationError("UNAUTHENTICATED", "Sign in is required.");
  }
  return actor;
}
