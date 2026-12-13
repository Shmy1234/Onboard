import Link from "next/link";

export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-semibold">You are offline</h1>
      <p className="mt-3 text-muted">Onboard needs a connection to load your library. Reconnect, then try again.</p>
      <Link href="/" className="mt-6 inline-block text-accent underline underline-offset-4">Back to the home page</Link>
    </section>
  );
}
