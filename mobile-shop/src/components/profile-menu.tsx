"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

const controlClass = "group grid size-9 place-items-center overflow-hidden rounded-full";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function imageSource(value: unknown) {
  const source = text(value);
  if (source.startsWith("/") && !source.startsWith("//")) return source;
  try {
    const url = new URL(source);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function ProfileAvatar({ sources, initial }: { sources: string[]; initial: string }) {
  const [imageIndex, setImageIndex] = useState(0);
  const source = sources[imageIndex];
  if (source) {
    // Profile images come from the customer and linked identity providers.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={source} alt="" width={44} height={44} className="size-full object-cover" referrerPolicy="no-referrer" onError={() => setImageIndex((index) => index + 1)} />;
  }
  if (initial) return <span aria-hidden="true" className="font-bold text-stone-800">{initial}</span>;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="12" cy="8" r="3.5" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" />
    </svg>
  );
}

function SignedInProfile({ user }: { user: User }) {
  const metadata = user.user_metadata;
  const google = user.identities?.find((identity) => identity.provider === "google")?.identity_data;
  const sources = [...new Set([metadata.avatar_url, metadata.picture, google?.avatar_url, google?.picture].map(imageSource).filter(Boolean))];
  const metadataName = text(metadata.full_name) || text(metadata.name);
  const [savedName, setSavedName] = useState("");

  useEffect(() => {
    if (metadataName) return;
    let active = true;
    void createClient().from("profiles").select("full_name").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (active) setSavedName(text(data?.full_name));
    });
    return () => { active = false; };
  }, [metadataName, user.id]);

  const nameOrEmail = metadataName || savedName || text(user.email);
  const initial = (Array.from(nameOrEmail)[0] ?? "").toLocaleUpperCase();
  return (
    <Link href="/profile" aria-label="Open profile" className={controlClass}>
      <ProfileAvatar key={JSON.stringify(sources)} sources={sources} initial={initial} />
    </Link>
  );
}

export function ProfileMenu() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let observedAuthUpdate = false;

    void supabase.auth.getSession().then(({ data }) => {
      if (active && !observedAuthUpdate) setUser(data.session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      observedAuthUpdate = true;
      if (active) setUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (user === undefined) return <span aria-hidden="true" className="block size-11 rounded-full bg-white" />;
  if (user) return <SignedInProfile key={user.id} user={user} />;

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("open-auth-modal"))}
      aria-label="Sign in"
      className={controlClass}
    >
      <Image
        src="/promotions/mascot.png"
        width={28}
        height={28}
        alt=""
        unoptimized
        className="object-contain motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-105"
      />
    </button>
  );
}
