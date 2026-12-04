import Image from "next/image";
import Link from "next/link";
import { AuthModal } from "@/components/auth-modal";
import { CartMenu } from "@/components/cart-menu";
import { ProfileMenu } from "@/components/profile-menu";
import { TopBrands } from "@/components/top-brands";


const links = [
  ["Home", "#home"], ["All Mobiles", "#brand-mobiles"], ["Brands", "#brands"],
  ["Latest Launches", "#brand-mobiles"], ["Trending Deals", "#deals"],
  ["Best Offers", "#deals"], ["About Us", "#about"], ["Contact Us", "#contact"],
];

export default function Home() {
  return (
    <div id="home" className="min-h-screen bg-white font-sans text-neutral-950">
      <header className="border-b border-neutral-200">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-2.5 px-4 py-2 md:grid-cols-[1fr_1.3fr_1fr] md:px-8">
          <a href="#home" className="flex items-center gap-2 font-bold tracking-tight">
            <Image src="/favicon.ico" width={32} height={32} alt="" />
            Arudra Mobiles
          </a>
          <label className="order-last col-span-2 flex items-center gap-2 rounded-full border border-neutral-300 bg-neutral-50 px-4 md:order-none md:col-span-1">
            <span className="sr-only">Search mobiles</span>
            <input type="search" className="min-w-0 flex-1 py-1.5 text-sm" placeholder="Search in Arudra Mobiles" />
            <span aria-hidden="true">⌕</span>
          </label>
          <div className="flex items-center justify-end gap-3">
            <Link href="/my-orders" className="whitespace-nowrap text-xs font-semibold hover:text-orange-700">
              My Orders
            </Link>
            <CartMenu />
            <ProfileMenu />
          </div>
        </div>
        <nav aria-label="Shop navigation" className="mx-auto flex max-w-7xl gap-5 overflow-x-auto whitespace-nowrap px-4 py-2 text-sm text-neutral-600 md:justify-between md:px-8">
          {links.map(([label, href]) => <a key={label} href={href} className="hover:text-orange-700">{label}</a>)}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-4 md:space-y-5 md:px-8">
        <section aria-label="Burgundy Fever promotion">
          <Image
            src="/promotions/top-banner.png"
            alt="Burgundy Fever: iPhone 18 Pro 256 GB and Meta Glasses promotion. See the catalog for current prices and availability."
            width={2464}
            height={820}
            sizes="(min-width: 1280px) 1216px, 95vw"
            preload
            className="block h-auto w-full"
          />
        </section>

        <TopBrands />
      </main>

      <footer className="bg-[#201109] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-5 px-4 py-5 md:px-8">
          <section id="about"><h2 className="font-bold">Arudra Mobiles</h2><p className="mt-1 text-sm text-neutral-300">Mobile phones and accessories</p></section>
          <section id="contact"><h2 className="font-bold">Store location</h2><p className="mt-1 text-sm text-neutral-300">India · 534202</p></section>
        </div>
      </footer>
      <AuthModal />
    </div>
  );
}
