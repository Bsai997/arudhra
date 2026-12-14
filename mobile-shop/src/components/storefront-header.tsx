import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { CartMenu } from "@/components/cart-menu";
import { ProfileMenu } from "@/components/profile-menu";
import { StorefrontSearch } from "@/components/storefront-search";
import { StorefrontBack } from "./storefront-back";
import "./storefront-header.css";

const links = [
  { label: "Home", href: "/", icon: "M3 10.5 10.4 3.8a2.4 2.4 0 0 1 3.2 0l7.4 6.7a2.8 2.8 0 0 1 1 2.1V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.4a2.8 2.8 0 0 1 1-2.1ZM9 22v-6a3 3 0 0 1 6 0v6" },
  { label: "All Mobiles", href: "/#brand-mobiles", icon: "M10 1.5h4A5.5 5.5 0 0 1 19.5 7v10a5.5 5.5 0 0 1-5.5 5.5h-4A5.5 5.5 0 0 1 4.5 17V7A5.5 5.5 0 0 1 10 1.5ZM10.5 19h3" },
  { label: "Special Deal", href: "/#deals", icon: "/promotions/special.png" },
{ label: "Latest", href: "/#top-discounts", icon: "M13 2.8 4.7 13.4a.7.7 0 0 0 .6 1.1h5.3l-.9 6.1a.7.7 0 0 0 1.2.6l8.4-10.6a.7.7 0 0 0-.6-1.1h-5.3l.8-6.1a.7.7 0 0 0-1.2-.6Z" },
  
  { label: "Brands", href: "/#brands", icon: "M5 3h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm11 0h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2Zm11 0h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2Z" },
  { label: "Reviews", href: "/#reviews", icon: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm6 4v6l5-3-5-3Z" },
 
  { label: "About Us", href: "/#about", icon: "/promotions/aboutus.png" },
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
              {icon.startsWith("/") ? (
                <Image src={icon} width={28} height={28} alt="" className="storefront-navigation-image" />
              ) : (
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
              )}
              <span>{label}</span>
            </Link>
          ))}
          {/* <Link className="storefront-contact" href="/#contact">Contact Us</Link> */}
        </nav>
      </header>
      <div aria-hidden="true" className="storefront-spacer" />
    </>
  );
}
