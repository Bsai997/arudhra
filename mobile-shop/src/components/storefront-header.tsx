import { Suspense } from "react";
import { StorefrontBack } from "./storefront-back";
import Image from "next/image";
import Link from "next/link";
import { CartMenu } from "@/components/cart-menu";
import { ProfileMenu } from "@/components/profile-menu";
import { StorefrontSearch } from "@/components/storefront-search";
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
            <span>Arudra Mobiles</span>
          </Link></div>
          <StorefrontSearch />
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
