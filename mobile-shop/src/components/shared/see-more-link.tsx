import Link from "next/link";

export function SeeMoreLink({ href }: { href: string }) {
  return (
    <Link href={href} className="discounts-see-more">
      See More
      <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 5 6 6 6-6M6 12l6 6 6-6" />
      </svg>
    </Link>
  );
}
