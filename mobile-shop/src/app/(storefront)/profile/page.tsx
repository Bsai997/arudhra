"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Address = {
  address_id?: number;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  landmark: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
};

const emptyAddress: Address = {
  recipient_name: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  landmark: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
  is_default: false,
};

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [address, setAddress] = useState<Address>(emptyAddress);

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) {
        router.replace("/?signin=1");
        setLoading(false);
        return;
      }

      setEmail(auth.session.user.email ?? "");
      setAvatarUrl(auth.session.user.user_metadata.avatar_url ?? "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", auth.session.user.id)
        .maybeSingle();

      if (profile) {
        setFullName(profile.full_name ?? "");
        setPhone(profile.phone ?? "");
      }

      const { data: savedAddresses } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", auth.session.user.id)
        .order("address_id");

      setAddresses((savedAddresses as Address[]) ?? []);
      setLoading(false);
    }

    loadProfile();
  }, [router]);

  async function saveProfile() {
    if (!fullName.trim() || !phone.trim()) {
      setMessage("Full name and mobile number are required.");
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setMessage("Enter a valid 10-digit mobile number.");
      return;
    }
    setSaving(true);
    setMessage("");
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;

    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, phone, updated_at: new Date().toISOString() })
      .eq("id", data.session.user.id);

    setSaving(false);
    setMessage(error ? "Could not save profile." : "Profile saved.");
  }

  async function saveAddress() {
    const requiredFields = [
      address.recipient_name,
      address.phone,
      address.address_line1,
      address.city,
      address.state,
      address.postal_code,
    ];
    if (requiredFields.some((value) => !value.trim())) {
      setMessage("Name, phone, address, city, state, and postal code are required.");
      return;
    }
    if (!/^\d{10}$/.test(address.phone.trim())) {
      setMessage("Enter a valid 10-digit mobile number.");
      return;
    }
    setSaving(true);
    setMessage("");
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;

    if (address.is_default) {
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", data.session.user.id);
    }

    const { error } = await supabase
      .from("addresses")
      .insert({ ...address, user_id: data.session.user.id });

    setSaving(false);
    if (error) {
      setMessage("Could not save address.");
      return;
    }

    setAddress(emptyAddress);
    setMessage("Address saved.");
    window.location.reload();
  }

  async function deleteAddress(addressId: number) {
    const supabase = createClient();
    await supabase.from("addresses").delete().eq("address_id", addressId);
    setAddresses((current) =>
      current.filter((item) => item.address_id !== addressId),
    );
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return <main className="min-h-screen bg-[#fcfaf7] p-8">Loading profile...</main>;
  }

  return (
    <main className="min-h-screen bg-[#fcfaf7]">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
          <button type="button" onClick={logout} className="rounded-full px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Log out</button>
        </div>
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fcfaf7] text-2xl">👤</span>
              )}
              <div>
                <p className="text-xs text-slate-500">Hello,</p>
                <p className="font-bold">{fullName || "Customer"}</p>
              </div>
            </div>
            <nav className="mt-6 space-y-2 text-sm">
              <p className="rounded bg-orange-50 px-3 py-2 font-bold text-orange-700">My Profile</p>
              <Link href="/cart" className="block rounded px-3 py-2">My Cart</Link>
            </nav>
          </aside>

          <div className="space-y-5">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="text-xl font-bold">Personal information</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-bold">
                  Full name
                  <input
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    className="mt-2 w-full rounded border border-slate-300 px-3 py-3 font-normal"
                  />
                </label>
                <label className="text-sm font-bold">
                  Mobile number
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    inputMode="tel"
                    pattern="[0-9]{10}"
                    required
                    className="mt-2 w-full rounded border border-slate-300 px-3 py-3 font-normal"
                  />
                </label>
                <label className="text-sm font-bold md:col-span-2">
                  Email address
                  <input value={email} disabled className="mt-2 w-full rounded border border-slate-200 bg-slate-50 px-3 py-3 text-slate-500" />
                </label>
              </div>
              <button type="button" onClick={saveProfile} disabled={saving} className="mt-5 rounded-xl bg-[#F26921] px-6 py-3 font-bold text-white">
                Save changes
              </button>
              {message && <p className="mt-3 text-sm font-bold">{message}</p>}
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="text-xl font-bold">Saved Addresses</h2>
              {addresses.map((item) => (
                <div key={item.address_id} className="mt-4 rounded border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {item.is_default && <span className="mr-2 rounded bg-[#fcfaf7] px-2 py-1 text-xs">DEFAULT</span>}
                      <strong>{item.recipient_name}</strong>
                      <p className="mt-2 text-sm">{item.address_line1}{item.address_line2 ? `, ${item.address_line2}` : ""}</p>
                      <p className="text-sm">{item.landmark ? `${item.landmark}, ` : ""}{item.city}, {item.state} - {item.postal_code}</p>
                      <p className="mt-1 text-sm">{item.phone}</p>
                    </div>
                    {item.address_id && (
                      <button type="button" onClick={() => deleteAddress(item.address_id!)} className="text-sm font-bold text-red-600">
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {([
                  ["recipient_name", "Recipient name"],
                  ["phone", "Mobile number"],
                  ["address_line1", "Address line 1"],
                  ["address_line2", "Address line 2"],
                  ["landmark", "Landmark"],
                  ["city", "City"],
                  ["state", "State"],
                  ["postal_code", "Postal code"],
                ] as const).map(([field, label]) => (
                  <label key={field} className="text-sm font-bold">
                    {label}
                    <input
                      value={address[field]}
                      onChange={(event) => setAddress((current) => ({ ...current, [field]: event.target.value }))}
                      required={[
                        "recipient_name",
                        "phone",
                        "address_line1",
                        "city",
                        "state",
                        "postal_code",
                      ].includes(field)}
                      className="mt-2 w-full rounded border border-slate-300 px-3 py-3 font-normal"
                    />
                  </label>
                ))}
                <label className="flex items-center gap-2 md:col-span-2 text-sm">
                  <input type="checkbox" checked={address.is_default} onChange={(event) => setAddress((current) => ({ ...current, is_default: event.target.checked }))} />
                  Set as default address
                </label>
              </div>
              <button type="button" onClick={saveAddress} disabled={saving} className="mt-5 rounded-xl bg-[#F26921] px-6 py-3 font-bold text-white">
                {saving ? "Saving address..." : "Save Address"}
              </button>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
