"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { loadStorefrontCatalog } from "@/lib/storefront-catalog";
import type { Brand } from "./all-mobiles";
import "./storefront-footer.css";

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

export function StorefrontFooter() {
  const year = useSyncExternalStore(subscribeToYear, getYear, getServerYear);
  const [brands, setBrands] = useState<Brand[]>([]);
  useEffect(() => {
    let active = true;
    loadStorefrontCatalog().then((catalog) => {
      if (active) setBrands(catalog.filter((brand) => brand.products.some(
        (product) => product.is_active !== false && product.product_variants.some((variant) => variant.is_active !== false),
      )));
    }).catch(() => { if (active) setBrands([]); });
    return () => { active = false; };
  }, []);

  return (
    <footer className="storefront-footer">
      <div className="storefront-footer-inner" data-reveal="pending">
        <div className="storefront-footer-grid">
          <section id="contact" className="storefront-footer-brand">
            <Link href="/" className="storefront-footer-logo">
              <Image src="/favicon.ico" width={32} height={32} alt="" />
              <span>Arudhra Mobiles</span>
            </Link>
            <p id="about">Shop mobile phones and accessories at Arudhra Mobiles.</p>
            <p>Store location · India · 534202</p>
          </section>
          <FooterGroup title="Shop" links={[
            { label: "All Mobiles", href: "/#brand-mobiles" },
            { label: "Top Brands", href: "/#brands" },
            { label: "Special Deals", href: "/#deals" },
            { label: "Top Discounts", href: "/#top-discounts" },
            { label: "Best Offers", href: "/#top-discounts" },
          ]} />
          {brands.length > 0 && <FooterGroup title="Popular Brands" links={brands.map((brand) => ({
            label: brand.brand_name,
            href: "/?brand=" + brand.brand_id + "#brand-mobiles",
          }))} />}
          <FooterGroup title="Customer Support" links={[
            { label: "Contact Us", href: "/#contact" },
            { label: "My Orders", href: "/my-orders" },
          ]} />
          <FooterGroup title="Company" links={[{ label: "About Us", href: "/#about" }]} />
        </div>
        <div className="storefront-footer-bottom">
          <p>© {year} Arudhra Mobiles</p>
          <button type="button" onClick={() => {
            const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
            window.scrollTo({ top: 0, behavior });
          }}>Back to Top</button>
        </div>
      </div>
    </footer>
  );
}
