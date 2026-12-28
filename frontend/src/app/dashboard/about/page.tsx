"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useState,
} from "react";
import { apiFetch, mediaUrl } from "@/lib/api";

// ---------- types ----------
type ValueItem = { _key: string; title: string; description: string };
type StatItem = { _key: string; value: string; label: string };

type AboutPage = {
  hero_title: string;
  hero_subtitle: string;
  hero_image: string | null;
  hero_image_name: string | null;
  introduction: string;
  mission: string;
  vision: string;
  values: { title: string; description: string }[];
  story: string;
  founded_year: number | null;
  stats: { value: string; label: string }[];
  location: string;
  email: string;
  phone: string;
  facebook_url: string;
  linkedin_url: string;
  x_url: string;
  instagram_url: string;
  updated_at: string;
};

type FormState = {
  heroTitle: string;
  heroSubtitle: string;
  introduction: string;
  mission: string;
  vision: string;
  values: ValueItem[];
  story: string;
  foundedYear: string;
  stats: StatItem[];
  location: string;
  email: string;
  phone: string;
  facebookUrl: string;
  linkedinUrl: string;
  xUrl: string;
  instagramUrl: string;
};

const EMPTY_FORM: FormState = {
  heroTitle: "About Us",
  heroSubtitle: "",
  introduction: "",
  mission: "",
  vision: "",
  values: [],
  story: "",
  foundedYear: "",
  stats: [],
  location: "",
  email: "",
  phone: "",
  facebookUrl: "",
  linkedinUrl: "",
  xUrl: "",
  instagramUrl: "",
};

const MAX_HERO_MB = 5;

function makeKey(): string {
  return Math.random().toString(36).slice(2);
}

// ============================================================
// PAGE
// ============================================================

export default function AboutEditorPage() {
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });
  const [heroImage, setHeroImage] = useState<File | null>(null);
  const [heroPreview, setHeroPreview] = useState<string | null>(null);
  const [removeHero, setRemoveHero] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // ---------- load on mount ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<AboutPage>("/api/about/");
        if (!cancelled) populateForm(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load About page."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---------- clear "saved" badge after 3s ----------
  useEffect(() => {
    if (!savedAt) return;
    const t = setTimeout(() => setSavedAt(null), 3000);
    return () => clearTimeout(t);
  }, [savedAt]);

  function populateForm(data: AboutPage) {
    setForm({
      heroTitle: data.hero_title || "About Us",
      heroSubtitle: data.hero_subtitle || "",
      introduction: data.introduction || "",
      mission: data.mission || "",
      vision: data.vision || "",
      values: (data.values || []).map((v) => ({
        _key: makeKey(),
        title: v.title || "",
        description: v.description || "",
      })),
      story: data.story || "",
      foundedYear: data.founded_year ? String(data.founded_year) : "",
      stats: (data.stats || []).map((s) => ({
        _key: makeKey(),
        value: s.value || "",
        label: s.label || "",
      })),
      location: data.location || "",
      email: data.email || "",
      phone: data.phone || "",
      facebookUrl: data.facebook_url || "",
      linkedinUrl: data.linkedin_url || "",
      xUrl: data.x_url || "",
      instagramUrl: data.instagram_url || "",
    });
    setHeroImage(null);
    setRemoveHero(false);
    setHeroPreview(mediaUrl(data.hero_image));
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  // ---------- hero image ----------
  function handleHeroChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    if (f && f.size > MAX_HERO_MB * 1024 * 1024) {
      setError(`Hero image must be ${MAX_HERO_MB} MB or smaller.`);
      return;
    }
    if (heroPreview && heroPreview.startsWith("blob:")) {
      URL.revokeObjectURL(heroPreview);
    }
    setHeroImage(f);
    setRemoveHero(false);
    setHeroPreview(f ? URL.createObjectURL(f) : null);
    setError(null);
  }

  function clearHero() {
    if (heroPreview && heroPreview.startsWith("blob:")) {
      URL.revokeObjectURL(heroPreview);
    }
    setHeroImage(null);
    setRemoveHero(true);
    setHeroPreview(null);
  }

  // ---------- values builder ----------
  function addValue() {
    setField("values", [
      ...form.values,
      { _key: makeKey(), title: "", description: "" },
    ]);
  }

  function updateValue(key: string, patch: Partial<ValueItem>) {
    setField(
      "values",
      form.values.map((v) => (v._key === key ? { ...v, ...patch } : v))
    );
  }

  function removeValue(key: string) {
    setField(
      "values",
      form.values.filter((v) => v._key !== key)
    );
  }

  function moveValue(key: string, dir: -1 | 1) {
    const idx = form.values.findIndex((v) => v._key === key);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= form.values.length) return;
    const next = [...form.values];
    [next[idx], next[j]] = [next[j], next[idx]];
    setField("values", next);
  }

  // ---------- stats builder ----------
  function addStat() {
    setField("stats", [
      ...form.stats,
      { _key: makeKey(), value: "", label: "" },
    ]);
  }

  function updateStat(key: string, patch: Partial<StatItem>) {
    setField(
      "stats",
      form.stats.map((s) => (s._key === key ? { ...s, ...patch } : s))
    );
  }

  function removeStat(key: string) {
    setField(
      "stats",
      form.stats.filter((s) => s._key !== key)
    );
  }

  function moveStat(key: string, dir: -1 | 1) {
    const idx = form.stats.findIndex((s) => s._key === key);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= form.stats.length) return;
    const next = [...form.stats];
    [next[idx], next[j]] = [next[j], next[idx]];
    setField("stats", next);
  }

  // ---------- submit ----------
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.heroTitle.trim()) {
      setError("Hero title is required.");
      return;
    }

    const fd = new FormData();
    fd.append("hero_title", form.heroTitle.trim());
    fd.append("hero_subtitle", form.heroSubtitle.trim());
    fd.append("introduction", form.introduction);
    fd.append("mission", form.mission);
    fd.append("vision", form.vision);
    fd.append(
      "values",
      JSON.stringify(
        form.values.map(({ _key, ...rest }) => rest)
      )
    );
    fd.append("story", form.story);
    fd.append("founded_year", form.foundedYear || "");
    fd.append(
      "stats",
      JSON.stringify(
        form.stats.map(({ _key, ...rest }) => rest)
      )
    );
    fd.append("location", form.location.trim());
    fd.append("email", form.email.trim());
    fd.append("phone", form.phone.trim());
    fd.append("facebook_url", form.facebookUrl.trim());
    fd.append("linkedin_url", form.linkedinUrl.trim());
    fd.append("x_url", form.xUrl.trim());
    fd.append("instagram_url", form.instagramUrl.trim());
    if (heroImage) fd.append("hero_image", heroImage);
    if (removeHero) fd.append("remove_hero_image", "true");

    setSubmitting(true);
    try {
      const updated = await apiFetch<AboutPage>("/api/about/", {
        method: "PATCH",
        body: fd,
      });
      populateForm(updated);
      setSavedAt(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSubmitting(false);
    }
  }

  // ============================================================
  // render
  // ============================================================
  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-[#0072CE] border-t-transparent" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading About page…
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#003B7A] dark:text-blue-300 sm:text-3xl">
            About Page
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Update the content shown on the public About page.
          </p>
        </div>
        {savedAt && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7AB800]/15 px-3 py-1 text-xs font-medium text-[#3d5a00] dark:bg-green-500/20 dark:text-green-300">
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m5 13 4 4L19 7"
              />
            </svg>
            Saved
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#E31E24]/30 bg-[#E31E24]/5 px-4 py-3 text-sm text-[#b91c1c] dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300"
        >
          <svg
            className="mt-0.5 h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 8v4m0 3.5h.01" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* ---------- Hero section ---------- */}
      <Section
        title="Hero"
        description="The top banner shown at the top of the About page."
      >
        <Field label="Hero title" required>
          <input
            type="text"
            required
            value={form.heroTitle}
            onChange={(e) => setField("heroTitle", e.target.value)}
            disabled={submitting}
            maxLength={200}
            placeholder="About Us"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </Field>

        <Field label="Hero subtitle" hint="Optional tagline under the title.">
          <input
            type="text"
            value={form.heroSubtitle}
            onChange={(e) => setField("heroSubtitle", e.target.value)}
            disabled={submitting}
            maxLength={300}
            placeholder="Who we are and what we do"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </Field>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Hero image{" "}
            <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 sm:w-72">
              {heroPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={heroPreview}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  <svg
                    className="h-8 w-8"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <circle cx="9" cy="11" r="1.5" />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m21 17-5-5-8 7"
                    />
                  </svg>
                </div>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <input
                type="file"
                accept="image/*"
                onChange={handleHeroChange}
                disabled={submitting}
                className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#003B7A] file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-[#002a57] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              />
              {heroPreview && (
                <button
                  type="button"
                  onClick={clearHero}
                  disabled={submitting}
                  className="text-xs font-medium text-[#b91c1c] hover:underline"
                >
                  Remove image
                </button>
              )}
              <p className="text-[11px] text-slate-400">
                16:9 recommended, max {MAX_HERO_MB} MB.
              </p>
            </div>
          </div>
        </div>
      </Section>

      {/* ---------- Introduction ---------- */}
      <Section
        title="Introduction"
        description="A short opening paragraph that appears right below the hero."
      >
        <textarea
          rows={4}
          value={form.introduction}
          onChange={(e) => setField("introduction", e.target.value)}
          disabled={submitting}
          placeholder="Introduce the organisation in a few sentences…"
          className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </Section>

      {/* ---------- Mission & Vision ---------- */}
      <Section
        title="Mission & Vision"
        description="The two statements that define what the organisation exists to do."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mission">
            <textarea
              rows={5}
              value={form.mission}
              onChange={(e) => setField("mission", e.target.value)}
              disabled={submitting}
              placeholder="Our mission is to…"
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
          <Field label="Vision">
            <textarea
              rows={5}
              value={form.vision}
              onChange={(e) => setField("vision", e.target.value)}
              disabled={submitting}
              placeholder="Our vision is…"
              className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
        </div>
      </Section>

      {/* ---------- Values ---------- */}
      <Section
        title="Core values"
        description="A short list of the principles that guide the work."
      >
        {form.values.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            No values added yet.
          </div>
        )}

        <div className="space-y-3">
          {form.values.map((v, idx) => (
            <div
              key={v._key}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Value {idx + 1}
                </span>
                <div className="flex items-center gap-0.5">
                  <RowButton
                    title="Move up"
                    disabled={submitting || idx === 0}
                    onClick={() => moveValue(v._key, -1)}
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 15l6-6 6 6"
                      />
                    </svg>
                  </RowButton>
                  <RowButton
                    title="Move down"
                    disabled={submitting || idx === form.values.length - 1}
                    onClick={() => moveValue(v._key, 1)}
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 9l6 6 6-6"
                      />
                    </svg>
                  </RowButton>
                  <RowButton
                    title="Remove"
                    disabled={submitting}
                    variant="danger"
                    onClick={() => removeValue(v._key)}
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 6l12 12M6 18L18 6"
                      />
                    </svg>
                  </RowButton>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={v.title}
                  onChange={(e) =>
                    updateValue(v._key, { title: e.target.value })
                  }
                  disabled={submitting}
                  placeholder="Title — e.g. Integrity"
                  className="block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={v.description}
                  onChange={(e) =>
                    updateValue(v._key, { description: e.target.value })
                  }
                  disabled={submitting}
                  placeholder="Short description"
                  className="block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addValue}
          disabled={submitting}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-[#0072CE] hover:bg-[#eef5fc] hover:text-[#003B7A] dark:border-slate-700 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" d="M12 5v14M5 12h14" />
          </svg>
          Add value
        </button>
      </Section>

      {/* ---------- Story ---------- */}
      <Section
        title="Story"
        description="The history and background of the organisation."
      >
        <textarea
          rows={8}
          value={form.story}
          onChange={(e) => setField("story", e.target.value)}
          disabled={submitting}
          placeholder="Tell the story of how the organisation started and grew…"
          className="block w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        <Field
          label="Year founded"
          hint="Shown as 'Founded in YYYY' on the public page."
        >
          <input
            type="number"
            min="1800"
            max="2100"
            value={form.foundedYear}
            onChange={(e) => setField("foundedYear", e.target.value)}
            disabled={submitting}
            placeholder="2015"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:max-w-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </Field>
      </Section>

      {/* ---------- Impact stats ---------- */}
      <Section
        title="Impact in numbers"
        description="Quick figures that summarise the reach and work of the organisation."
      >
        {form.stats.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            No stats added yet.
          </div>
        )}

        <div className="space-y-2">
          {form.stats.map((s, idx) => (
            <div
              key={s._key}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <input
                type="text"
                value={s.value}
                onChange={(e) => updateStat(s._key, { value: e.target.value })}
                disabled={submitting}
                maxLength={30}
                placeholder="50+"
                className="w-24 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-semibold text-[#003B7A] outline-none focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-blue-300"
              />
              <input
                type="text"
                value={s.label}
                onChange={(e) => updateStat(s._key, { label: e.target.value })}
                disabled={submitting}
                maxLength={100}
                placeholder="Projects completed"
                className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <div className="flex shrink-0 items-center gap-0.5">
                <RowButton
                  title="Move up"
                  disabled={submitting || idx === 0}
                  onClick={() => moveStat(s._key, -1)}
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 15l6-6 6 6"
                    />
                  </svg>
                </RowButton>
                <RowButton
                  title="Move down"
                  disabled={submitting || idx === form.stats.length - 1}
                  onClick={() => moveStat(s._key, 1)}
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 9l6 6 6-6"
                    />
                  </svg>
                </RowButton>
                <RowButton
                  title="Remove"
                  disabled={submitting}
                  variant="danger"
                  onClick={() => removeStat(s._key)}
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 6l12 12M6 18L18 6"
                    />
                  </svg>
                </RowButton>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addStat}
          disabled={submitting}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-[#0072CE] hover:bg-[#eef5fc] hover:text-[#003B7A] dark:border-slate-700 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" d="M12 5v14M5 12h14" />
          </svg>
          Add stat
        </button>
      </Section>

      {/* ---------- Contact ---------- */}
      <Section
        title="Contact details"
        description="Where people can reach the organisation."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location">
            <input
              type="text"
              value={form.location}
              onChange={(e) => setField("location", e.target.value)}
              disabled={submitting}
              maxLength={200}
              placeholder="Lilongwe, Malawi"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
          <Field label="Phone">
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setField("phone", e.target.value)}
              disabled={submitting}
              maxLength={50}
              placeholder="+265 1 234 567"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
        </div>
        <Field label="Email">
          <input
            type="email"
            value={form.email}
            onChange={(e) => setField("email", e.target.value)}
            disabled={submitting}
            placeholder="info@example.org"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 sm:max-w-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </Field>
      </Section>

      {/* ---------- Social ---------- */}
      <Section
        title="Social links"
        description="Full URLs shown as icons in the footer and About page."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Facebook">
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setField("facebookUrl", e.target.value)}
              disabled={submitting}
              placeholder="https://facebook.com/…"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
          <Field label="LinkedIn">
            <input
              type="url"
              value={form.linkedinUrl}
              onChange={(e) => setField("linkedinUrl", e.target.value)}
              disabled={submitting}
              placeholder="https://linkedin.com/company/…"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
          <Field label="X (Twitter)">
            <input
              type="url"
              value={form.xUrl}
              onChange={(e) => setField("xUrl", e.target.value)}
              disabled={submitting}
              placeholder="https://x.com/…"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
          <Field label="Instagram">
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setField("instagramUrl", e.target.value)}
              disabled={submitting}
              placeholder="https://instagram.com/…"
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0072CE] focus:ring-4 focus:ring-[#0072CE]/15 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </Field>
        </div>
      </Section>

      {/* ---------- Actions ---------- */}
      <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end dark:border-slate-800">
        <button
          type="submit"
          disabled={submitting}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#E31E24] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E31E24]/20 transition hover:bg-[#c4161c] focus:outline-none focus:ring-4 focus:ring-[#E31E24]/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting && (
            <svg
              className="h-4 w-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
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
          {submitting ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

// ============================================================
// Layout primitives
// ============================================================

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
      <header className="mb-5">
        <h2 className="text-base font-semibold text-[#003B7A] dark:text-blue-300">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="text-[#E31E24]"> *</span>}
      </label>
      {children}
      {hint && (
        <p className="mt-1 text-[11px] text-slate-400">{hint}</p>
      )}
    </div>
  );
}

function RowButton({
  title,
  disabled,
  variant = "default",
  onClick,
  children,
}: {
  title: string;
  disabled?: boolean;
  variant?: "default" | "danger";
  onClick: () => void;
  children: React.ReactNode;
}) {
  const styles =
    variant === "danger"
      ? "hover:bg-red-50 hover:text-[#b91c1c] dark:hover:bg-red-950/30"
      : "hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800";

  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded text-slate-400 transition disabled:opacity-30 ${styles}`}
    >
      {children}
    </button>
  );
}