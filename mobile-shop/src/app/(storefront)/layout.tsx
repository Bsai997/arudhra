import type { ReactNode } from "react";
import { AuthModal } from "@/components/auth-modal";
import { StorefrontHeader } from "@/components/storefront-header";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fcfaf7] font-sans text-stone-950">
      <StorefrontHeader />
      {children}
      <AuthModal />
    </div>
  );
}
