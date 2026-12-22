import type { ReactNode } from "react";
import { AuthModal } from "@/components/auth/auth-modal";
import { PhonePopup } from "@/components/auth/phone-popup";
import { StorefrontHeader } from "@/components/layout/storefront-header";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <div className="storefront-page-content bg-[#fcfaf7] font-sans text-stone-950">
      <StorefrontHeader />
      {children}
      <AuthModal />
      <PhonePopup />
    </div>
  );
}
