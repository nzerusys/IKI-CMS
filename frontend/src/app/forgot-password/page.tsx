"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/api/auth/password-reset/", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#eef5fc] via-white to-[#f3f9ec]" />
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#0072CE]/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[#E31E24]/15 blur-3xl" />
      </div>

      <section className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white/90 p-8 shadow-xl shadow-[#003B7A]/10 backdrop-blur-sm sm:p-10">
        <div className="mb-8 flex flex-col items-center">
          <div className="relative mb-4 h-20 w-64">
            <Image
              src="/logo.jpg"
              alt="Invest in Knowledge"
              fill
              priority
              sizes="(max-width: 640px) 200px, 256px"
              className="object-contain"
            />
          </div>
          <div className="mb-2 h-1 w-12 rounded-full bg-[#E31E24]" />
          <h1 className="text-center text-xl font-semibold tracking-tight text-[#003B7A]">
            Reset your password
          </h1>
          <p className="mt-1 text-center text-sm text-slate-500">
            Enter your account email and we&apos;ll send you a reset link
          </p>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#7AB800]/30 bg-[#7AB800]/10 px-4 py-3 text-sm text-[#3d5a00]">
              If an account exists for <strong>{email}</strong>, a password
              reset link has been sent. Check your inbox (or the server
              console in development).
            </div>
            <Link
              href="/login"
              className="block text-center text-sm font-medium text-[#0072CE] hover:text-[#003B7A] hover:underline"
            >
              ← Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@investinknowledge.mw"
                className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#E31E24]/30 bg-[#E31E24]/5 px-4 py-3 text-sm text-[#b91c1c]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E31E24] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/25 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? "Sending…" : "Send reset link"}
            </button>

            <Link
              href="/login"
              className="block text-center text-sm font-medium text-[#0072CE] hover:text-[#003B7A] hover:underline"
            >
              ← Back to sign in
            </Link>
          </form>
        )}
      </section>
    </main>
  );
}