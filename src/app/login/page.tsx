"use client";

import React, { useActionState, useState } from "react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = { ok: false, message: "" };

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const currentYear = new Date().getFullYear();

  return (
    <div className="login-layout">
      <header className="login-banner">
        <h1 className="login-banner-title">
          Poverty Elimination Program [PE] - Dashboard
        </h1>
      </header>

      <main className="login-main">
        <div className="login-card">
          <h2 className="login-card-title">Login</h2>
          <form action={formAction} className="login-form">
            <div className="login-field">
              <label htmlFor="regionId" className="login-label">
                Region ID
              </label>
              <input
                id="regionId"
                name="regionId"
                type="text"
                autoComplete="username"
                placeholder="e.g. SO-001"
                disabled={isPending}
                className="login-input"
              />
            </div>
            <div className="login-field">
              <label htmlFor="password" className="login-label">
                Password
              </label>
              <div className="login-password-wrap">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  disabled={isPending}
                  className="login-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="login-toggle-pwd"
                  title={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? "🙈" : "👁"}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isPending} className="login-submit">
              {isPending ? "Signing in..." : "Login"}
            </button>
            {state && !state.ok && state.message && (
              <div className="login-error" role="alert">
                {state.message}
              </div>
            )}
          </form>
        </div>
      </main>

      <footer className="login-footer">
        Copyright (c) - Silver Jubilee Development Agency - {currentYear}
      </footer>
    </div>
  );
}
