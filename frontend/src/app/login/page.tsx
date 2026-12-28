"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex h-screen w-full items-center justify-center overflow-hidden px-4 py-4">
      {/* Brand-coloured ambient background — clipped so orbs never cause scroll */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#eef5fc] via-white to-[#f3f9ec]" />
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#0072CE]/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-[#E31E24]/15 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7AB800]/15 blur-3xl" />
      </div>

      <section className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-xl shadow-[#003B7A]/10 backdrop-blur-sm sm:p-7">
        {/* Brand header — compact */}
        <div className="mb-5 flex flex-col items-center">
          <div className="relative mb-2 h-12 w-44">
            <Image
              src="/logo.jpg"
              alt="Invest in Knowledge"
              fill
              priority
              sizes="176px"
              className="object-contain"
            />
          </div>
          <div className="mb-1.5 h-0.5 w-10 rounded-full bg-[#E31E24]" />
          <h1 className="text-center text-lg font-semibold leading-tight tracking-tight text-[#003B7A]">
            Admin Sign In
          </h1>
          <p className="mt-0.5 hidden text-center text-xs text-slate-500 sm:block">
            Manage the Invest in Knowledge website content
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Email address
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m4 7 8 6 8-6"
                  />
                </svg>
              </span>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@investinknowledge.mw"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] font-medium text-[#0072CE] transition hover:text-[#003B7A] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  aria-hidden="true"
                >
                  <rect
                    x="5"
                    y="11"
                    width="14"
                    height="9"
                    rx="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 11V8a4 4 0 1 1 8 0v3"
                  />
                </svg>
              </span>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition hover:text-[#003B7A]"
              >
                {showPassword ? (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10.7 10.7 0 0 1 12 5c5 0 8.5 4.2 9.8 7-.4 1-1.2 2.3-2.4 3.6M6.2 6.2C4.6 7.3 3.5 8.8 2.2 12c1.3 2.8 4.8 7 9.8 7 1.5 0 2.9-.4 4.1-1"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.2 12C3.5 8.8 7 5 12 5s8.5 3.8 9.8 7c-1.3 3.2-4.8 7-9.8 7S3.5 15.2 2.2 12Z"
                    />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-3 py-2 text-xs text-[#b91c1c]"
            >
              <svg
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 8v4m0 3.5h.01" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="relative flex w-full items-center justify-center gap-2 rounded-lg bg-[#E31E24] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/25 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting && (
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-90"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
                />
              </svg>
            )}
            {submitting ? "Signing in…" : "Sign In"}
          </button>
        </form>

        {/* Footer accent */}
        <div className="mt-5 flex items-center justify-center gap-2 text-[10px] text-slate-400">
          <span className="h-1 w-1 rounded-full bg-[#0072CE]" />
          <span className="h-1 w-1 rounded-full bg-[#E31E24]" />
          <span className="h-1 w-1 rounded-full bg-[#7AB800]" />
          <span className="ml-1">Authorized administrators only</span>
        </div>
      </section>
    </main>
  );
}