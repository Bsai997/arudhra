import { Suspense } from "react";
import { AdminLogin } from "@/components/admin-login";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-100">
          <p className="text-sm text-slate-600">Loading login…</p>
        </main>
      }
    >
      <AdminLogin />
    </Suspense>
  );
}
