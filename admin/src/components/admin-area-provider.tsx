"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  consumePendingAdminLogin,
  normalizeAdminPhone,
} from "@/lib/admin-auth";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export type AdminBanner = {
  banner_id: number;
  image_url: string;
  storage_path: string;
  alt_text: string;
  sort_order: number;
  is_active: boolean;
};

export type AdminBrand = { brand_id: number; brand_name: string };
export type AdminProduct = {
  product_id: number;
  brand_id: number;
  product_name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};
export type AdminVariant = {
  variant_id: number;
  product_id: number;
  sku: string;
  ram_gb: number;
  storage_gb: number;
  color: string;
  price: number;
  mrp_price: number | null;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
};
export type AdminCatalog = {
  brands: AdminBrand[];
  products: AdminProduct[];
  variants: AdminVariant[];
};
type AccessState = "checking" | "forbidden" | "ready";
const adminDataCacheTimeMs = 30_000;

type AdminAreaContextValue = {
  access: AccessState;
  accessNotice: string;
  currentUser: string;
  loadCatalog: (refresh?: boolean) => Promise<AdminCatalog>;
  loadBanners: (refresh?: boolean) => Promise<AdminBanner[]>;
};

const AdminAreaContext = createContext<AdminAreaContextValue | null>(null);

export function AdminAreaProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [access, setAccess] = useState<AccessState>("checking");
  const [accessNotice, setAccessNotice] = useState("");
  const [currentUser, setCurrentUser] = useState("");
  const accessCheckStarted = useRef(false);
  const catalogCache = useRef<AdminCatalog | null>(null);
  const catalogCachedAt = useRef(0);
  const catalogRequest = useRef<Promise<AdminCatalog> | null>(null);
  const catalogRequestId = useRef(0);
  const bannerCache = useRef<AdminBanner[] | null>(null);
  const bannerCachedAt = useRef(0);
  const bannerRequest = useRef<Promise<AdminBanner[]> | null>(null);
  const bannerRequestId = useRef(0);

  const loadCatalog = useCallback(async (refresh = false) => {
    if (
      !refresh &&
      catalogCache.current &&
      Date.now() - catalogCachedAt.current < adminDataCacheTimeMs
    ) {
      return catalogCache.current;
    }
    if (!refresh && catalogRequest.current) return catalogRequest.current;

    const requestId = ++catalogRequestId.current;
    const request = (async () => {
      const response = await fetch("/api/admin/catalog", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load the catalog.");
      return result as AdminCatalog;
    })();
    catalogRequest.current = request;

    try {
      const result = await request;
      if (requestId === catalogRequestId.current) {
        catalogCache.current = result;
        catalogCachedAt.current = Date.now();
      }
      return result;
    } finally {
      if (requestId === catalogRequestId.current) catalogRequest.current = null;
    }
  }, []);

  const loadBanners = useCallback(async (refresh = false) => {
    if (
      !refresh &&
      bannerCache.current &&
      Date.now() - bannerCachedAt.current < adminDataCacheTimeMs
    ) {
      return bannerCache.current;
    }
    if (!refresh && bannerRequest.current) return bannerRequest.current;

    const requestId = ++bannerRequestId.current;
    const request = (async () => {
      const response = await fetch("/api/admin/banners", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load promotions.");
      return (result as { banners: AdminBanner[] }).banners;
    })();
    bannerRequest.current = request;

    try {
      const result = await request;
      if (requestId === bannerRequestId.current) {
        bannerCache.current = result;
        bannerCachedAt.current = Date.now();
      }
      return result;
    } finally {
      if (requestId === bannerRequestId.current) bannerRequest.current = null;
    }
  }, []);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.replace(new URL("/login", window.location.origin).toString());
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (accessCheckStarted.current) return;
    accessCheckStarted.current = true;

    async function checkAccess() {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.auth.getUser();
      if (error) console.error("Unable to read admin session:", error);
      if (!data.user) {
        router.replace("/login");
        return;
      }

      const pendingLogin = consumePendingAdminLogin();
      if (pendingLogin?.method === "email-phone") {
        let loginError: "identity" | "verify" | null = null;
        const pendingEmail = pendingLogin.email.trim().toLowerCase();
        const pendingPhone = normalizeAdminPhone(pendingLogin.phone);
        if (
          !pendingEmail ||
          !/^\d{10}$/.test(pendingPhone) ||
          (data.user.email ?? "").trim().toLowerCase() !== pendingEmail
        ) {
          loginError = "identity";
        } else {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("email, phone")
            .eq("id", data.user.id)
            .maybeSingle();
          if (profileError) {
            console.error("Unable to verify admin login identity:", profileError);
            loginError = "verify";
          } else if (
            !profile?.email ||
            profile.email.trim().toLowerCase() !== pendingEmail ||
            normalizeAdminPhone(profile.phone ?? "") !== pendingPhone
          ) {
            loginError = "identity";
          }
        }

        if (loginError) {
          const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
          if (signOutError) console.error("Unable to clear rejected admin session:", signOutError);
          router.replace(`/login?loginError=${loginError}`);
          return;
        }
      }

      setCurrentUser(data.user.email ?? "");
      const response = await fetch("/api/admin/session", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.status === 403) {
        setAccess("forbidden");
        return;
      }
      if (!response.ok) {
        setAccessNotice("Unable to verify admin access. Refresh and try again.");
        setAccess("forbidden");
        return;
      }
      setAccess("ready");
    }

    void checkAccess().catch((error: unknown) => {
      console.error("Unable to verify admin access:", error);
      setAccessNotice(error instanceof Error ? error.message : "Unable to verify admin access.");
      setAccess("forbidden");
    });
  }, [router]);

  const value = useMemo(
    () => ({ access, accessNotice, currentUser, loadCatalog, loadBanners }),
    [access, accessNotice, currentUser, loadCatalog, loadBanners],
  );

  return <AdminAreaContext.Provider value={value}>{children}</AdminAreaContext.Provider>;
}

export function useAdminArea() {
  const context = useContext(AdminAreaContext);
  if (!context) throw new Error("useAdminArea must be used within AdminAreaProvider.");
  return context;
}
