import { Suspense } from "react";
import { AuthForm } from "@/components/shell/AuthForm";
import { GuestButton } from "@/components/shell/GuestButton";
import { providers } from "@/server/auth/config";

export const metadata = { title: "Create your account" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <GuestButton label="Try the demo as a guest" variant="secondary" className="[&_button]:w-full" />
      <div className="my-6 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-divider" />or<span className="h-px flex-1 bg-divider" /></div>
      <h1 className="font-display text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Your library starts with three sample runs in a Getting started folder.</p>
      <Suspense fallback={<div className="skeleton h-64" />}>
        <AuthForm mode="sign-up" providers={providers()} />
      </Suspense>
    </>
  );
}
