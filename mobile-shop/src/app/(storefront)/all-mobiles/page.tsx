import type { Metadata } from "next";
import { Suspense } from "react";
import { AllMobilesCatalogStatus, AllMobilesPageCatalog } from "@/components/catalog/all-mobiles-page-catalog";

export const metadata: Metadata = { title: "All Mobiles | Arudhra Mobiles" };

export default function AllMobilesPage() {
  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <Suspense fallback={<AllMobilesCatalogStatus />}>
        <AllMobilesPageCatalog />
      </Suspense>
    </main>
  );
}
