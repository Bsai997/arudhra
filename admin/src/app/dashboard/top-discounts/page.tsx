import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin-dashboard";

export default function DashboardPage() {
  return <Suspense fallback={<p role="status" className="p-6">Loading admin dashboard…</p>}><AdminDashboard mode="discounts" /></Suspense>;
}
