import Image from "next/image";
import Link from "next/link";
import type { FormEvent } from "react";
import "./admin-storefront.css";

const icons = {
  home: "m3 11 9-8 9 8v9h-6v-6H9v6H3z",
  phone: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm4 17h2",
  launches: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  deals: "m3 4 8 0 10 10-7 7L3 10zm5 4h.01",
  offers: "m13 2-9 12h7l-1 8 10-12h-7z",
  about: "M12 11v5m0-8h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z",
  search: "M21 21l-4.5-4.5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z",
  close: "m6 6 12 12M6 18 18 6",
  back: "M19 12H5m7 7-7-7 7-7",
  edit: "m15 5 4 4M4 20l4-.8L20 7a2.8 2.8 0 0 0-4-4L4.8 15z",
  add: "M12 5v14M5 12h14",
  remove: "M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3",
  filters: "M4 7h16M4 12h16M4 17h16M9 5v4m6 1v4m-4 1v4",
  profile: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2",
  signOut: "M10 17l5-5-5-5m5 5H3m9-8h7v16h-7",
} as const;

export function AdminIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
}

const links = [
  { label: "Home", hash: "", icon: "home" },
  { label: "All Mobiles", hash: "#brand-mobiles", icon: "phone" },
  { label: "Special Deal", hash: "#deals", icon: "deals" },
  { label: "Brands", hash: "#brands", icon: "launches" },
  { label: "Best Offers", hash: "#top-discounts", icon: "offers" },
  { label: "About Us", hash: "#about", icon: "about" },
] as const;

export function AdminHeader({ search, onSearchChange, onSearch, onSignOut, account, detail = false }: {
  search: string;
  onSearchChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  onSignOut: () => void;
  account?: string;
  detail?: boolean;
}) {
  return (
    <header className="admin-storefront-header">
      <div className="admin-storefront-toolbar">
        <div className="admin-storefront-identity">
          {detail && <Link href="/dashboard" className="admin-storefront-back" aria-label="Back to dashboard"><AdminIcon name="back" /></Link>}
          <Link href="/dashboard" className="admin-storefront-logo">
            <Image src="/promotions/favicon.ico" width={28} height={28} alt="" />
            <span>ARUDRA Mobiles</span>
          </Link>
        </div>
        <form role="search" onSubmit={onSearch} className="admin-storefront-search">
          <input type="search" aria-label={detail ? "Search similar mobiles" : "Search mobiles"} placeholder="Search in Arudhra Mobiles"
            value={search} onChange={(event) => onSearchChange(event.target.value)} />
          {search && <button type="button" aria-label="Clear search" onClick={() => onSearchChange("")}><AdminIcon name="close" /></button>}
          <button type="submit" aria-label="Search"><AdminIcon name="search" /></button>
        </form>
        <div className="admin-storefront-account">
          {account && <span className="admin-storefront-profile" role="img" aria-label="Admin profile" title={account}><AdminIcon name="profile" /></span>}
          <button type="button" onClick={onSignOut} className="admin-storefront-sign-out"><AdminIcon name="signOut" />Sign out</button>
        </div>
      </div>
      <nav aria-label="Admin navigation" className="admin-storefront-nav">
        {links.map(({ label, hash, icon }) => (
          <Link key={label} href={detail ? "/dashboard" + hash : hash || "#home"}>
            <AdminIcon name={icon} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </header>
  );
}
