"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ProfileMenu() {
  const [signedIn, setSignedIn] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();

    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      setSignedIn(Boolean(data.session));
      setAvatarUrl(data.session?.user.user_metadata.avatar_url ?? null);
    }

    checkSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      setAvatarUrl(session?.user.user_metadata.avatar_url ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!signedIn) {
    return (
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(new CustomEvent("open-auth-modal"))
        }
        aria-label="Sign in" className="grid size-9 place-items-center rounded-full hover:bg-orange-50"
      >
        <Image src="/promotions/mascot.png" width={28} height={28} alt="" />
      </button>
    );
  }

  return (
    <Link
      href="/profile"
      aria-label="Open profile"
      className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-slate-100"
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt="Profile"
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        <Image src="/promotions/mascot.png" width={28} height={28} alt="" />
      )}
    </Link>
  );
}
