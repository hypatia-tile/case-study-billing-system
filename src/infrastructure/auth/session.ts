import { createHmac, timingSafeEqual } from "node:crypto";
import { sessionSecret } from "../config";
import type { Actor, Role } from "@/domain/types";

const COOKIE_NAME = "billing_session";
const MAX_AGE_SECONDS = 60 * 60 * 8;

export type SessionPayload = Actor & { exp: number };

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

export function createSessionCookie(actor: Actor): { name: string; value: string; maxAge: number } {
  const payload: SessionPayload = {
    ...actor,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return {
    name: COOKIE_NAME,
    value: `${encoded}.${sign(encoded)}`,
    maxAge: MAX_AGE_SECONDS,
  };
}

export function readSessionCookie(value: string | undefined): Actor | null {
  if (!value) {
    return null;
  }
  const [encoded, signature] = value.split(".");
  if (!encoded || !signature) {
    return null;
  }
  const expected = sign(encoded);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (payload.role !== "OPERATOR" && payload.role !== "MANAGER") {
      return null;
    }
    return {
      id: payload.id,
      username: payload.username,
      displayName: payload.displayName,
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

export function sessionCookieName(): string {
  return COOKIE_NAME;
}
