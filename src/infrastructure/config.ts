import path from "node:path";

export function databasePath(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "billing.sqlite");
}

export function sessionSecret(): string {
  return process.env.SESSION_SECRET ?? "local-development-session-secret";
}
