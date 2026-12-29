import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSessionCookie, sessionCookieName } from "@/infrastructure/auth/session";
import type { Actor } from "@/domain/types";

export async function currentActor(): Promise<Actor | null> {
  const jar = await cookies();
  return readSessionCookie(jar.get(sessionCookieName())?.value);
}

export async function requirePageActor(): Promise<Actor> {
  const actor = await currentActor();
  if (!actor) {
    redirect("/login");
  }
  return actor;
}
