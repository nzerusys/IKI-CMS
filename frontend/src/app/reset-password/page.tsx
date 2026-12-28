"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { apiFetch } from "@/lib/api";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== passwordConfirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/api/auth/password-reset/confirm/", {
        method: "POST",
        body: JSON.stringify({
          uid,
          token,
          password,
          password_confirm: passwordConfirm,
        }),
      });
      setSuccess(true);
      setTimeout(() => router.replace("/login"), 2000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reset password."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!uid || !token) {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="rounded-xl border border-[#E31E24]/30 bg-[#E31E24]/5 px-4 py-3 text-sm text-[#b91c1c]"
        >
          This reset link is missing its token. Request a new one.
        </div>
        <Link
          href="/forgot-password"
          className="block text-center text-sm font-medium text-[#0072CE] hover:text-[#003B7A] hover:underline"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#7AB800]/30 bg-[#7AB800]/10 px-4 py-3 text-sm text-[#3d5a00]">
          Password updated. Redirecting you to sign in…
        </div>
        <Link
          href="/login"
          className="block text-center text-sm font-medium text-[#0072CE] hover:text-[#003B7A] hover:underline"
        >
          Go to sign in now
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          New password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15"
        />
      </div>

      <div>
        <label
          htmlFor="passwordConfirm"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Confirm new password
        </label>
        <input
          id="passwordConfirm"
          type="password"
          autoComplete="new-password"
          required
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
          placeholder="Repeat the password"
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
        {submitting ? "Resetting…" : "Reset password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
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
            Choose a new password
          </h1>
          <p className="mt-1 text-center text-sm text-slate-500">
            Enter and confirm your new password below
          </p>
        </div>

        <Suspense
          fallback={
            <p className="text-center text-sm text-slate-500">
              Loading…
            </p>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </section>
    </main>
  );
}