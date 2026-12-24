"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import type { AdminBrand } from "./admin-area-provider";
import "./admin-footer.css";

type FooterLink = { label: string; href: string };

function FooterGroup({ title, links }: { title: string; links: FooterLink[] }) {
  const list = <ul>{links.map(({ label, href }) => <li key={label}><Link href={href}>{label}</Link></li>)}</ul>;
  return (
    <div className="storefront-footer-group">
      <div className="storefront-footer-desktop"><h2>{title}</h2>{list}</div>
      <details className="storefront-footer-mobile"><summary>{title}</summary>{list}</details>
    </div>
  );
}

const subscribeToYear = () => () => {};
const getYear = () => String(new Date().getFullYear());
const getServerYear = () => "";

export function AdminFooter({ brands }: { brands: AdminBrand[] }) {
  const year = useSyncExternalStore(subscribeToYear, getYear, getServerYear);
  return (
    <footer className="storefront-footer">
      <div className="storefront-footer-inner">
        <div className="storefront-footer-grid">
          <section id="contact" className="storefront-footer-brand">
            <Link href="/dashboard" className="storefront-footer-logo">
              <Image src="/promotions/favicon.ico" width={32} height={32} alt="" />
              <span>Arudra Mobiles</span>
            </Link>
            <p id="about">Shop mobile phones and accessories at Arudra Mobiles.</p>
            <p>Store location · India · 534202</p>
          </section>
          <FooterGroup title="Shop" links={[
            { label: "All Mobiles", href: "/dashboard/all-mobiles" },
            { label: "Top Brands", href: "/dashboard#brands" },
            { label: "Special Deals", href: "/dashboard#top-discounts" },
            { label: "Top Discounts", href: "/dashboard/top-discounts" },
            { label: "Best Offers", href: "/dashboard/top-discounts" },
          ]} />
          {brands.length > 0 && <FooterGroup title="Popular Brands" links={brands.map((brand) => ({
            label: brand.brand_name,
            href: "/dashboard/all-mobiles?brand=" + brand.brand_id,
          }))} />}
          <FooterGroup title="Customer Support" links={[
            { label: "Contact Us", href: "/dashboard#contact" },
            { label: "Customer Reviews", href: "/dashboard#reviews" },
          ]} />
          <FooterGroup title="Company" links={[{ label: "About Us", href: "/dashboard#about" }]} />
        </div>
        <div className="storefront-footer-bottom">
          <p>© {year} Arudra Mobiles</p>
          <button type="button" onClick={() => {
            const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
            window.scrollTo({ top: 0, behavior });
          }}>Back to Top</button>
        </div>
      </div>
    </footer>
  );
}
