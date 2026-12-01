"use client";

import { AuthModal } from "@/components/auth-modal";
import { TopBrands } from "@/components/top-brands";
import { CartMenu } from "@/components/cart-menu";
import { ProfileMenu } from "@/components/profile-menu";
import { createClient } from "@/lib/supabase/client";
import arudhraImage from "./sale.jpg";
import arudraImageman from "./arudhra.jpg";

function PhoneIllustration({ dark = false }: { dark?: boolean }) {
  return (
    <div className="relative h-44 w-28" aria-hidden="true">
      <div
        className={`absolute inset-0 rounded-[22px] border-[5px] ${
          dark ? "border-slate-950 bg-slate-800" : "border-slate-800 bg-slate-100"
        }`}
      >
        <div className="absolute left-1/2 top-2 h-1 w-8 -translate-x-1/2 rounded-full bg-slate-600" />
        <div className="absolute left-3 top-5 grid grid-cols-2 gap-2">
          <span className="h-9 w-9 rounded-full border-4 border-slate-700 bg-slate-950" />
          <span className="h-9 w-9 rounded-full border-4 border-slate-700 bg-slate-950" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7f7f5] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 lg:px-6">
          <button
  className="flex shrink-0 items-center gap-2 text-left"
  type="button"
  aria-label="Arudhra Mobiles home"
>
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img
    src="/favicon.ico"
    alt="Arudhra Mobiles"
    className="h-8 w-8 shrink-0 object-contain"
  />
  <span className="whitespace-nowrap text-lg font-black tracking-tight">
    Arudhra Mobiles
  </span>
</button>


          <label className="mx-auto hidden w-full max-w-lg md:block">
            <span className="sr-only">Search mobiles</span>
            <span className="flex items-center rounded-full border border-slate-300 bg-slate-50 px-4">
              <input
                className="h-10 w-full bg-transparent text-sm outline-none"
                placeholder="Search in Arudhra Mobiles"
              />
              <span aria-hidden="true">⌕</span>
            </span>
          </label>

          <div className="ml-auto flex items-center gap-3 text-xs">
            <button type="button" className="hidden text-left sm:block">
              <span className="block text-[10px] text-slate-400">ESTD:</span>
              <span className="font-bold">Arudhra</span>
            </button>
            <CartMenu />
            <ProfileMenu />
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 py-3 text-xs font-medium lg:px-6">
          {["Home", "All Mobiles", "Brands", "Latest Launches", "Trending Deals", "Best Offers", "About Us", "Contact Us"].map(
            (item) => (
              <button type="button" key={item} className={item === "Home" ? "font-bold" : "text-slate-500"}>
                {item}
              </button>
            ),
          )}
        </nav>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-4 lg:px-6">
        <section className="grid gap-3 lg:grid-cols-[1.5fr_.8fr]">
          <div className="relative overflow-hidden rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-rose-100 via-white to-sky-100 p-5">
            <div className="relative z-10 max-w-[260px]">
              <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
                Limited Offer
              </span>
              <h1 className="mt-5 text-2xl font-black sm:text-5xl">iPhone 18 Pro</h1>
              <p className="mt-2 text-2xl font-black">₹1,64,900</p>
              <p className="mt-3 text-sm text-slate-600">256GB · Premium Titanium</p>
            </div>
            <div className="absolute bottom-3 right-4 flex h-[90%] items-end sm:right-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={arudhraImage.src}
                alt="iPhone 18 Pro"
                className="h-44 w-auto rounded-2xl object-contain shadow-lg sm:h-48"
              />
            </div>
          </div>

          
        </section>

        <section className="mt-3 grid gap-3 md:grid-cols-[1fr_2fr]">
          <div className="flex min-h-44 items-center justify-center rounded-2xl bg-gradient-to-br from-red-700 via-orange-500 to-yellow-400 p-6 text-center text-white">
            <div>
              <p className="text-2xl font-black">ARUDRA</p>
              <p className="text-4xl font-black">MEGA OFFERS</p>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_1.1fr] items-center rounded-2xl border-2 border-amber-400 bg-white p-4">
            <div>
              <h2 className="text-xl font-black">Apple iPhone 18 Pro</h2>
              <p className="mt-2 text-sm text-slate-500">Black, 256 GB</p>
              <p className="mt-1 text-sm line-through">₹79,000</p>
              <p className="mt-1 font-bold text-green-700">Arudhra price</p>
              <p className="text-xl font-black">₹79,000</p>
              <button
                type="button"
                onClick={async () => {
                  const supabase = createClient();
                  const { data } = await supabase.auth.getSession();
                  if (!data.session) {
                    window.dispatchEvent(new CustomEvent("open-auth-modal"));
                  }
                }}
                className="mt-3 rounded-lg bg-orange-500 px-5 py-2 text-sm font-bold text-white"
              >
                Add to Cart
              </button>
            </div>
            {/* <img src={arudraImageman.src} alt="iPhone 18 Pro" className="h-30 w-90 rounded-2xl object-contain" /> */}
          </div>
        </section>

        <TopBrands />

      </div>

      <AuthModal />
    </main>
  );
}
