import { useEffect, useState } from "react";
import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { FiArrowRight, FiLock, FiShield } from "react-icons/fi";
import PasswordField from "@/components/admin/PasswordField";
import { FormField } from "@/components/recruitment/ApplicationForm";
import { apiRequest } from "@/lib/recruitment/client";
import { siteConfig } from "@/data/siteConfig";

export default function AdminLoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/api/admin/auth/status")
      .then((data) => {
        if (!active) return;
        if (data.user) {
          router.replace("/admin");
          return;
        }
        setSetupRequired(Boolean(data.setupRequired));
        setChecking(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const endpoint = setupRequired
        ? "/api/admin/auth/setup"
        : "/api/admin/auth/login";
      await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(values),
      });
      await router.replace("/admin");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-slate-100">
      <Head>
        <title>Admin Sign In | {siteConfig.companyName}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4 sm:px-10">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
            <Image
              src="/anondo-universal-services-logo.jpg"
              alt={siteConfig.companyName}
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          </span>
          <span className="text-sm font-bold text-white sm:text-base">
            {siteConfig.companyName}
          </span>
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-primary">
          <FiShield className="h-3.5 w-3.5" /> Recruitment Portal
        </span>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-slate-900 shadow-2xl sm:p-9">
          {checking ? (
            <p className="py-10 text-center text-sm font-medium text-slate-500">
              Verifying portal status...
            </p>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                {setupRequired ? (
                  <FiShield className="h-6 w-6" />
                ) : (
                  <FiLock className="h-6 w-6" />
                )}
              </div>

              <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
                {setupRequired
                  ? "Initialize Primary Admin"
                  : "Administrator Sign In"}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                {setupRequired
                  ? "Create the first owner account to secure your AUSL Recruitment & HR workspace."
                  : `Sign in to manage career openings and applications for ${siteConfig.shortName}.`}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {setupRequired && (
                  <FormField
                    label="Administrator Full Name"
                    name="full_name"
                    placeholder="e.g. AUSL HR Director"
                    autoComplete="name"
                    maxLength={120}
                    required
                    disabled={busy}
                  />
                )}

                <FormField
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="admin@anondouniversalserviceslimited.com"
                  autoComplete="username"
                  maxLength={254}
                  required
                  disabled={busy}
                />

                <PasswordField
                  label={
                    setupRequired
                      ? "Create Password (min 12 characters)"
                      : "Password"
                  }
                  name="password"
                  minLength={setupRequired ? 12 : undefined}
                  showStrength={setupRequired}
                  autoComplete={
                    setupRequired ? "new-password" : "current-password"
                  }
                  required
                  disabled={busy}
                />

                {setupRequired && (
                  <PasswordField
                    label="Confirm Password"
                    name="confirm"
                    minLength={12}
                    autoComplete="new-password"
                    required
                    disabled={busy}
                  />
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-white shadow-md transition hover:bg-secondary disabled:opacity-60"
                >
                  {busy
                    ? "Please wait..."
                    : setupRequired
                    ? "Create Owner Account & Enter"
                    : "Sign In to Dashboard"}
                  <FiArrowRight className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-slate-500">
        <Link href="/" className="hover:text-white">
          {siteConfig.companyName}
        </Link>{" "}
        · Authorized Personnel Only
      </footer>
    </div>
  );
}

AdminLoginPage.adminPage = true;
