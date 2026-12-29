"use client";

import { useActionState } from "react";
import type { ActionState } from "../actions";

export function ActionForm({
  action,
  children,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction}>
      {state.error ? <p className="error">{state.error}</p> : null}
      {state.message ? <p className="success">{state.message}</p> : null}
      {children}
      <p>
        <button type="submit" disabled={pending}>
          {pending ? "Working..." : submitLabel}
        </button>
      </p>
    </form>
  );
}
