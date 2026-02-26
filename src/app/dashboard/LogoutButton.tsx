"use client";

import { useTransition } from "react";
import { logoutAction } from "./actions";

export default function LogoutButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => startTransition(() => logoutAction())}
      disabled={isPending}
      className="dashboard-logout-btn"
      aria-label="Logout"
    >
      {isPending ? "…" : "Logout"}
    </button>
  );
}
