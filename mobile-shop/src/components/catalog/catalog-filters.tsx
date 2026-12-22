"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import type { Brand } from "../home/all-mobiles";
import "./catalog-filters.css";

const filterNames = ["brand", "ram", "storage", "minPrice", "maxPrice", "stock", "sort"] as const;

export function copyCatalogParams(params: Pick<URLSearchParams, "get">) {
  const copy = new URLSearchParams();
  for (const name of ["q", ...filterNames]) {
    const value = params.get(name);
    if (value) copy.set(name, value);
  }
  return copy;
}

export function readCatalogFilters(params: Pick<URLSearchParams, "get">) {
  return {
    brand: params.get("brand") ?? "",
    ram: params.get("ram") ?? "",
    storage: params.get("storage") ?? "",
    minPrice: Number(params.get("minPrice")) || 0,
    maxPrice: Number(params.get("maxPrice")) || 0,
    stock: params.get("stock") === "1",
    sort: params.get("sort") ?? "",
  };
}

export function CatalogFilters({ heading, brands, ramOptions, storageOptions, relevance = false, discountSorts = false }: {
  heading: ReactNode;
  brands: Brand[];
  ramOptions: number[];
  storageOptions: number[];
  relevance?: boolean;
  discountSorts?: boolean;
}) {
  const params = useSearchParams();
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const values = readCatalogFilters(params);
  // Mount the selects again when the catalog options arrive after the URL values.
  const formKey = [params.toString(), brands.length, ramOptions.length, storageOptions.length].join("|");
  const activeCount = filterNames.filter((name) => name !== "sort" && values[name]).length;

  function closePanel() {
    setExpanded(false);
    toggleRef.current?.focus();
  }

  function updateFilters(formData?: FormData) {
    const url = new URL(window.location.href);
    const previous = url.search;
    for (const name of filterNames) {
      const value = formData?.get(name);
      const isZeroPrice = (name === "minPrice" || name === "maxPrice") && Number(value) === 0;
      if (typeof value === "string" && value && !isZeroPrice) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    if (url.search !== previous) window.history.pushState(null, "", url);
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateFilters(new FormData(event.currentTarget));
    closePanel();
  }

  return (
    <div className="catalog-filter-header">
      <div className="catalog-filter-heading">
        {heading}
        <button ref={toggleRef} type="button" className="catalog-filter-toggle" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(!expanded)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 6h6m4 0h6M4 12h11m4 0h1M4 18h2m4 0h10M12 4v4m5 2v4M8 16v4" />
          </svg>
          Filters
          {activeCount > 0 && <span className="catalog-filter-badge"><span className="sr-only">Active filters: </span>{activeCount}</span>}
          <svg className="catalog-filter-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>

      <div id={panelId} className="catalog-filter-panel" data-expanded={expanded} inert={!expanded}>
        <div className="catalog-filter-content">
          <form key={formKey} aria-label="Product filters" className="catalog-filters" onSubmit={applyFilters} onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closePanel();
            }
          }}>
            <label>Brand<select name="brand" defaultValue={values.brand}><option value="">All brands</option>{brands.map((brand) => <option key={brand.brand_id} value={brand.brand_id}>{brand.brand_name}</option>)}</select></label>
            <label>RAM<select name="ram" defaultValue={values.ram}><option value="">Any RAM</option>{ramOptions.map((value) => <option key={value} value={value}>{value} GB</option>)}</select></label>
            <label>Storage<select name="storage" defaultValue={values.storage}><option value="">Any storage</option>{storageOptions.map((value) => <option key={value} value={value}>{value} GB</option>)}</select></label>
            <label>Minimum price (₹)<input type="number" name="minPrice" min="0" defaultValue={values.minPrice || ""} placeholder="Any price" /></label>
            <label>Maximum price (₹)<input type="number" name="maxPrice" min="0" defaultValue={values.maxPrice || ""} placeholder="Any price" /></label>
            <label>Sort by<select name="sort" defaultValue={values.sort}><option value="">{relevance ? "Relevance" : "Default"}</option><option value="low">Price low to high</option><option value="high">Price high to low</option><option value="discount">{discountSorts ? "Highest discount percentage" : "Highest discount"}</option>{discountSorts && <option value="savings">Highest savings</option>}</select></label>
            <div className="catalog-filter-actions">
              <label className="catalog-stock"><input type="checkbox" name="stock" value="1" defaultChecked={values.stock} /> In stock only</label>
              <button className="catalog-apply" type="submit">Apply filters</button>
              <button className="catalog-clear" type="button" onClick={(event) => {
                event.currentTarget.form?.reset();
                updateFilters();
                closePanel();
              }}>Clear all</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
