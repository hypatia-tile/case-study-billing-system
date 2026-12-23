import Link from "next/link";
import { logoutAction } from "../actions";
import type { Actor } from "@/domain/types";

export function AppShell({ actor, children }: { actor: Actor; children: React.ReactNode }) {
  return (
    <div className="shell">
      <aside className="nav">
        <h1>Billing desk</h1>
        <p>
          {actor.displayName}
          <br />
          <span>{actor.role === "MANAGER" ? "Manager" : "Operator"}</span>
        </p>
        <nav>
          <Link href="/">Overview</Link>
          <Link href="/customers">Customers</Link>
          <Link href="/contracts">Contracts</Link>
          <Link href="/billing">Billing</Link>
          <Link href="/charges">Charges</Link>
          <Link href="/collections">Collections</Link>
          <Link href="/simulator">Processor simulator</Link>
        </nav>
        <form action={logoutAction}>
          <button className="secondary" type="submit">
            Sign out
          </button>
        </form>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
