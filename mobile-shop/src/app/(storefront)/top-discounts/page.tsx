import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscountedMobiles, DiscountsHeading } from "@/components/catalog/discounted-mobiles";

export const metadata: Metadata = { title: "ARUDRA Top Discounts" };

export default function TopDiscountsPage() {
  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <Suspense fallback={<><DiscountsHeading /><p role="status" className="mt-4">Loading discounted mobiles…</p></>}>
        <DiscountedMobiles />
      </Suspense>
    </main>
  );
}
