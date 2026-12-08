"use client";

import type { ReactNode } from "react";
import { AdminAreaProvider } from "@/components/admin-area-provider";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <AdminAreaProvider>{children}</AdminAreaProvider>;
}
