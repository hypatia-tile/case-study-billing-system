import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="login-wrap">
      <section className="panel" style={{ width: 380 }}>
        <h1>Sign in</h1>
        <p className="muted">
          Local demonstration accounts: operator / operator-pass and manager / manager-pass.
        </p>
        <LoginForm />
      </section>
    </div>
  );
}
