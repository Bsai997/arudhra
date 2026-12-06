import { Suspense } from "react";
import { StorefrontBack } from "./storefront-back";
import Image from "next/image";
import Link from "next/link";
import { CartMenu } from "@/components/cart-menu";
import { ProfileMenu } from "@/components/profile-menu";
import "./storefront-header.css";

const links = [
  ["Home", "/"], ["All Mobiles", "/#brand-mobiles"], ["Brands", "/#brands"],
  ["Latest Launches", "/#brand-mobiles"], ["Trending Deals", "/#deals"],
  ["Best Offers", "/?sort=discount#brand-mobiles"], ["About Us", "/#about"], ["Contact Us", "/#contact"],
];

export function StorefrontHeader() {
  return (
    <>
      <header className="storefront-header">
        <div className="storefront-toolbar">
          <div className="storefront-identity"><Suspense fallback={null}><StorefrontBack /></Suspense><Link href="/" className="storefront-logo">
            <Image src="/favicon.ico" width={28} height={28} alt="" />
            <span>Arudhra Mobiles</span>
          </Link></div>
          <form action="/#brand-mobiles" role="search" className="storefront-search">
            
            <input type="search" name="q" aria-label="Search mobiles" placeholder="Search in Arudhra Mobiles" />
            <button type="submit" aria-label="Submit search"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg></button>
          </form>
          <div className="storefront-actions">
            <Link href="/my-orders" className="storefront-orders">My Orders</Link>
            <CartMenu />
            <ProfileMenu />
          </div>
        </div>
        <nav aria-label="Shop navigation" className="storefront-navigation">
          {links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
        </nav>
      </header>
      <div aria-hidden="true" className="storefront-spacer" />
    </>
  );
}
