import { Suspense } from "react";
import { HeroCarousel } from "@/components/hero-carousel";
import { HomeReveals } from "@/components/home-reveals";
import { TopBrands } from "@/components/top-brands";

export default function Home() {
  return (
    <div id="home" className="min-h-screen bg-white font-sans text-neutral-950">
      <main className="mx-auto max-w-7xl space-y-3 px-4 pt-3 pb-7 md:space-y-4 md:pb-9 md:px-8">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Welcome to "Arudra Website"
        </h1>
        <HeroCarousel />

        <Suspense fallback={<p className="py-8 text-sm text-stone-600">Loading catalog…</p>}>
          {/* Start observing only after the catalog boundary hydrates. */}
          <HomeReveals><TopBrands /></HomeReveals>
        </Suspense>
      </main>
    </div>
  );
}
