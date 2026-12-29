"use client";

import { ActionForm } from "../components/ActionForm";
import { loginAction } from "../actions";

export function LoginForm() {
  return (
    <ActionForm action={loginAction} submitLabel="Sign in">
      <p>
        <label>
          Username
          <input name="username" autoComplete="username" required />
        </label>
      </p>
      <p>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
      </p>
    </ActionForm>
  );
}
