import Image from "next/image";
import Link from "next/link";
import type { FormEvent } from "react";
import "./admin-header.css";

const links = [
  { label: "Home", href: "/dashboard", icon: "M3 10.5 10.4 3.8a2.4 2.4 0 0 1 3.2 0l7.4 6.7a2.8 2.8 0 0 1 1 2.1V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.4a2.8 2.8 0 0 1 1-2.1ZM9 22v-6a3 3 0 0 1 6 0v6" },
  { label: "All Mobiles", href: "/dashboard#brand-mobiles", icon: "M10 1.5h4A5.5 5.5 0 0 1 19.5 7v10a5.5 5.5 0 0 1-5.5 5.5h-4A5.5 5.5 0 0 1 4.5 17V7A5.5 5.5 0 0 1 10 1.5ZM10.5 19h3" },
  { label: "Special Deal", href: "/dashboard#top-discounts", icon: "/promotions/special.png" },
{ label: "Latest", href: "/dashboard#top-discounts", icon: "M13 2.8 4.7 13.4a.7.7 0 0 0 .6 1.1h5.3l-.9 6.1a.7.7 0 0 0 1.2.6l8.4-10.6a.7.7 0 0 0-.6-1.1h-5.3l.8-6.1a.7.7 0 0 0-1.2-.6Z" },
  
  { label: "Brands", href: "/dashboard#brands", icon: "M5 3h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm11 0h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2Zm11 0h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2Z" },
  { label: "Reviews", href: "/dashboard#reviews", icon: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm6 4v6l5-3-5-3Z" },
 
  { label: "About Us", href: "/dashboard#about", icon: "/promotions/aboutus.png" },
];

export function AdminHeader({ search, onSearch, onSearchChange, email, onSignOut, detail = false }: {
  search: string;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  onSearchChange: (value: string) => void;
  email: string;
  onSignOut: () => void;
  detail?: boolean;
}) {
  return <>
    <header className="admin-header">
      <div className="admin-toolbar">
        <div className="admin-identity">
          {detail && <Link href="/dashboard" aria-label="Back to dashboard" className="admin-back">←</Link>}
          <Link href="/dashboard" className="admin-logo">
            <Image src="/promotions/favicon.ico" width={28} height={28} alt="" />
            <span>ARUDRA Mobiles</span>
          </Link>
        </div>
        <form onSubmit={onSearch} role="search" className="admin-search">
          <input type="search" aria-label="Search mobiles" placeholder="Search in Arudra Mobiles"
            value={search} onChange={(event) => onSearchChange(event.target.value)} />
          {search && <button type="button" aria-label="Clear search" onClick={() => onSearchChange("")}>×</button>}
          <button type="submit" aria-label="Search">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
              <circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" />
            </svg>
          </button>
        </form>
        <div className="admin-account">
          {email && <span title={email}>{email}</span>}
          <button type="button" onClick={onSignOut}>Sign out</button>
        </div>
      </div>
      <nav aria-label="Admin navigation" className="admin-navigation">
        {links.map(({ label, href, icon }) => (
          <Link key={label} href={href}>
            {icon.startsWith("/") ? <Image src={icon} width={28} height={28} alt="" /> : (
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
            )}
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </header>
    <div aria-hidden="true" className="admin-spacer" />
  </>;
}
