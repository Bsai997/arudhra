"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ProfileMenu() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      setSignedIn(Boolean(data.session));

    }

    checkSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });

    return () => subscription.unsubscribe();
  }, []);

  const controlClass = "group grid size-9 place-items-center rounded-full";
  const mascot = (
    <Image
      src="/promotions/mascot.png"
      width={28}
      height={28}
      alt=""
      unoptimized
      className="object-contain motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-105"
    />
  );

  if (signedIn) {
    return (
      <Link href="/profile" aria-label="Open profile" className={controlClass}>
        {mascot}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("open-auth-modal"))}
      aria-label="Sign in"
      className={controlClass}
    >
      {mascot}
    </button>
  );
}
