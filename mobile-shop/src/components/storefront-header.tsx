import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { CartMenu } from "@/components/cart-menu";
import { ProfileMenu } from "@/components/profile-menu";
import { StorefrontSearch } from "@/components/storefront-search";
import { StorefrontBack } from "./storefront-back";
import "./storefront-header.css";

const links = [
  { label: "Home", href: "/", icon: "m3 11 9-8 9 8v9h-6v-6H9v6H3z" },
  { label: "All Mobiles", href: "/#brand-mobiles", icon: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm4 17h2" },
  { label: "Special Deal", href: "/#deals", icon: "M3 4h8l10 10-7 7L3 10zm5 4h.01" },
  { label: "Brands", href: "/#brands", icon: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z" },
  { label: "Best Offers", href: "/#top-discounts", icon: "m13 2-9 12h7l-1 8 10-12h-7z" },
  { label: "About Us", href: "/#about", icon: "M12 11v5m0-8h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" },
];

export function StorefrontHeader() {
  return (
    <>
      <header className="storefront-header">
        <div className="storefront-toolbar">
          <div className="storefront-identity">
            <Suspense fallback={null}><StorefrontBack /></Suspense>
            <Link href="/" className="storefront-logo">
              <Image src="/favicon.ico" width={28} height={28} alt="" />
              <span>ARUDRA Mobiles</span>
            </Link>
          </div>
          <StorefrontSearch />
          <Link href="/my-orders" aria-label="My Orders" className="storefront-orders">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16l1 14H3zM8 8V6a4 4 0 0 1 8 0v2" /></svg>
            <span>My Orders</span>
          </Link>
          <div className="storefront-cart"><CartMenu /></div>
          <div className="storefront-profile"><ProfileMenu /></div>
        </div>
        <nav aria-label="Shop navigation" className="storefront-navigation">
          {links.map(({ label, href, icon }) => (
            <Link key={href} href={href}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
              <span>{label}</span>
            </Link>
          ))}
          <Link className="storefront-contact" href="/#contact">Contact Us</Link>
        </nav>
      </header>
      <div aria-hidden="true" className="storefront-spacer" />
    </>
  );
}
