import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-20 text-center text-white">
      <h1 className="text-3xl font-bold">Unable to sign in</h1>
      <p className="mt-4 text-slate-400">
        Authentication could not be completed. Please try again.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950"
      >
        Return home
      </Link>
    </main>
  );
}
