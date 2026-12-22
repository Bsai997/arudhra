import { Suspense } from "react";
import { SearchResults, SearchSkeleton } from "@/components/catalog/search-results";
import "@/components/catalog/search-results.css";

export default function SearchPage() {
  return (
    <main className="storefront-search-page mx-auto min-h-[70vh] w-full max-w-7xl px-3 py-5 sm:px-6 lg:px-8">
      <Suspense fallback={<SearchSkeleton />}>
        <SearchResults />
      </Suspense>
    </main>
  );
}
