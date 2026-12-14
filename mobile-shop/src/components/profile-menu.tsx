"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

const controlClass = "group grid size-9 place-items-center overflow-hidden rounded-full";

function ProfileAvatar() {
  return (
    <span className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-white">
      <Image
        src="/promotions/mascot.png"
        width={40}
        height={40}
        alt=""
        unoptimized
        className="size-9 max-w-none shrink-0 scale-85 object-cover object-top motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-95"
      />
    </span>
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

  if (user === undefined) return <span aria-hidden="true" className={`${controlClass} size-11`}><ProfileAvatar /></span>;
  if (user) return <Link href="/profile" aria-label="Open profile" className={controlClass}><ProfileAvatar /></Link>;

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("open-auth-modal"))}
      aria-label="Sign in"
      className={controlClass}
    >
      <ProfileAvatar />
    </button>
  );
}
