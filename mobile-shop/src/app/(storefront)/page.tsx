import { Suspense } from "react";
import { HeroCarousel } from "@/components/hero-carousel";
import { HomeReveals } from "@/components/home-reveals";
import { TopBrands } from "@/components/top-brands";


const banner = {
  src: "/promotions/top-banner.png",
  alt: "Burgundy Fever: iPhone 18 Pro and Meta Glasses promotion. See the catalog for current prices and availability.",
};

const slides = [
  { id: "promotion-1", ...banner },
  { id: "promotion-2", ...banner },
  { id: "promotion-3", ...banner },
  { id: "promotion-4", ...banner },
] as const;

export default function Home() {
  return (
    <div id="home" className="min-h-screen bg-white font-sans text-neutral-950">
      <main className="mx-auto max-w-7xl space-y-3 px-4 pt-3 pb-7 md:space-y-4 md:pb-9 md:px-8">
        <HeroCarousel slides={slides} />

        <Suspense fallback={<p className="py-8 text-sm text-stone-600">Loading catalog…</p>}>
          {/* Start observing only after the catalog boundary hydrates. */}
          <HomeReveals><TopBrands /></HomeReveals>
        </Suspense>
      </main>

      <footer className="bg-[#201109] text-white">
        <HomeReveals>
          <div data-reveal="pending" className="mx-auto flex max-w-7xl flex-wrap justify-between gap-5 px-4 py-7 md:px-8">
            <section id="about"><h2 className="font-bold">Arudra Mobiles</h2><p className="mt-1 text-sm text-neutral-300">Mobile phones and accessories</p></section>
            <section id="contact"><h2 className="font-bold">Store location</h2><p className="mt-1 text-sm text-neutral-300">India · 534202</p></section>
          </div>
        </HomeReveals>
      </footer>
    </div>
  );
}
