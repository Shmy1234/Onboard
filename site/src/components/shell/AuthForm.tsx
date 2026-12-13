"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Script from "next/script";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { saveRun } from "@/server/library/actions";
import { Button } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";

interface Providers {
  readonly github: boolean;
  readonly google: boolean;
  readonly email: boolean;
  readonly turnstile: string | null;
}

const input = "mt-1 block min-h-11 w-full rounded-md border border-divider bg-raised px-3 text-text placeholder:text-muted focus:border-accent";

export function AuthForm({ mode, providers }: { mode: "sign-in" | "sign-up"; providers: Providers }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function afterAuth() {
    const duplicate = params.get("duplicate");
    if (duplicate) {
      await saveRun(duplicate);
      router.push("/app/library");
    } else {
      router.push("/app");
    }
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError(null);
    const token = String(form.get("cf-turnstile-response") ?? "");
    const fetchOptions = token ? { headers: { "x-captcha-response": token } } : undefined;
    const result =
      mode === "sign-up"
        ? await authClient.signUp.email({ email, password, name: String(form.get("name") ?? "") || email.split("@")[0] || "You", fetchOptions })
        : await authClient.signIn.email({ email, password, fetchOptions });
    setBusy(false);
    if (result.error) {
      setError(result.error.status === 429 ? "Too many attempts. Wait a minute, then try again." : (result.error.message ?? "That did not work. Check your details and try again."));
      return;
    }
    await afterAuth();
  }

  const social = (provider: "github" | "google") => authClient.signIn.social({ provider, callbackURL: "/app" });

  return (
    <div>
      <form onSubmit={submit} className="space-y-4" noValidate={false}>
        {mode === "sign-up" ? (
          <label className="block text-sm font-medium">Name<input name="name" autoComplete="name" className={input} /></label>
        ) : null}
        <label className="block text-sm font-medium">Email<input name="email" type="email" required autoComplete="email" className={input} /></label>
        <label className="block text-sm font-medium">
          Password
          <input name="password" type="password" required minLength={8} autoComplete={mode === "sign-up" ? "new-password" : "current-password"} className={input} />
        </label>
        {mode === "sign-up" && providers.turnstile ? (
          <>
            <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
            <div className="cf-turnstile" data-sitekey={providers.turnstile} />
          </>
        ) : null}
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        <Button type="submit" variant="primary" icon={<ArrowRight />} disabled={busy} className="w-full">
          {busy ? "Working" : mode === "sign-up" ? "Create account" : "Sign in"}
        </Button>
      </form>
      {providers.github || providers.google ? (
        <div className="mt-5 grid gap-2">
          {providers.github ? <Button type="button" onClick={() => social("github")}>Continue with GitHub</Button> : null}
          {providers.google ? <Button type="button" onClick={() => social("google")}>Continue with Google</Button> : null}
        </div>
      ) : null}
      <p className="mt-6 text-sm text-muted">
        {mode === "sign-up" ? (
          <>Already have an account? <Link className="text-accent underline underline-offset-4" href="/sign-in">Sign in</Link></>
        ) : (
          <>New here? <Link className="text-accent underline underline-offset-4" href="/sign-up">Create an account</Link></>
        )}
        {mode === "sign-in" && providers.email ? (
          <> · <Link className="text-accent underline underline-offset-4" href="/forgot-password">Forgot password</Link></>
        ) : null}
      </p>
    </div>
  );
}
