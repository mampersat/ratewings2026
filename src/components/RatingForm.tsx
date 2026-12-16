"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import HoneypotField from "./HoneypotField";
import TurnstileWidget, { type TurnstileHandle } from "./TurnstileWidget";
import { HONEYPOT_FIELD } from "@/lib/honeypot";
import { TURNSTILE_FIELD } from "@/lib/turnstile";
import { RATING_VERDICTS, type RatingKey } from "@/lib/verdicts";
import { HEAT_RAMP } from "@/lib/heat";

const TURNSTILE_ENABLED = !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Props = {
  spotId: string;
};

const AXES: { key: RatingKey; label: string; heat?: boolean; hero?: boolean }[] = [
  { key: "overall", label: "Overall", hero: true },
  { key: "sauce", label: "Heat", heat: true },
  { key: "crispy", label: "Crispiness" },
  { key: "value", label: "Value" },
];

const defaultScores = (): Record<RatingKey, number> => ({
  overall: 7,
  sauce: 7,
  crispy: 7,
  value: 7,
});

function TickScale({
  axisKey,
  value,
  onChange,
  heat,
}: {
  axisKey: RatingKey;
  value: number;
  onChange: (n: number) => void;
  heat?: boolean;
}) {
  function handleKey(e: React.KeyboardEvent) {
    let next = value;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(10, value + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(1, value - 1);
    else if (e.key === "Home") next = 1;
    else if (e.key === "End") next = 10;
    else return;
    e.preventDefault();
    onChange(next);
    // Keep keyboard focus on the newly selected tick so the focus ring tracks the value.
    const group = e.currentTarget as HTMLElement;
    (group.children[next - 1] as HTMLElement | undefined)?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={`${axisKey} rating, ${value} of 10`}
      onKeyDown={handleKey}
      className="flex gap-1"
    >
      {Array.from({ length: 10 }, (_, i) => {
        const level = i + 1;
        const filled = level <= value;
        const selected = level === value;
        const bg = !filled
          ? "#2c2521"
          : heat
          ? HEAT_RAMP[i]
          : "#f97316";
        return (
          <button
            key={level}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${level} of 10`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(level)}
            style={{
              backgroundColor: bg,
              boxShadow: selected && heat ? `0 0 12px ${HEAT_RAMP[i]}` : undefined,
            }}
            className={`h-9 flex-1 rounded-[3px] border transition-[background-color,box-shadow,transform] duration-150 motion-reduce:transition-none hover:scale-y-110 ${
              filled ? "border-transparent" : "border-[#3a322d]"
            } ${selected ? "ring-2 ring-[#f4ede2] ring-offset-2 ring-offset-[#1a1614]" : ""}`}
          />
        );
      })}
    </div>
  );
}

function readUsernameCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.split("; ").find((c) => c.startsWith("rw_uname="));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : "";
}

export default function RatingForm({ spotId }: Props) {
  const router = useRouter();
  const [scores, setScores] = useState(defaultScores());
  const [notes, setNotes] = useState("");
  const [username, setUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [verificationNeeded, setVerificationNeeded] = useState(false);
  const verification = useRef<TurnstileHandle>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const handleToken = useCallback((token: string) => setTurnstileToken(token), []);

  useEffect(() => setUsername(readUsernameCookie()), []);

  const setScore = (key: RatingKey, n: number) =>
    setScores((s) => ({ ...s, [key]: n }));

  function ensureUserCookie() {
    if (!document.cookie.split("; ").find((c) => c.startsWith("rw_uid="))) {
      // randomUUID is unavailable in insecure contexts (e.g. http://<lan-ip> in dev)
      const id =
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
              b.toString(16).padStart(2, "0")
            ).join("");
      document.cookie = `rw_uid=${id}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setVerificationNeeded(false);

    const trimmedUsername = username.trim();
    if (!trimmedUsername || trimmedUsername.toLowerCase() === "anonymous") {
      setError(trimmedUsername ? "Please choose a username other than Anonymous." : "Please enter a username.");
      return;
    }

    if (TURNSTILE_ENABLED && !turnstileToken) {
      setVerificationNeeded(true);
      return;
    }

    setSubmitting(true);
    try {
      ensureUserCookie();
      document.cookie = `rw_uname=${encodeURIComponent(trimmedUsername)}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
      const honeypot = new FormData(e.currentTarget).get(HONEYPOT_FIELD) ?? "";

      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spotId,
          username: trimmedUsername,
          ...scores,
          notes,
          [HONEYPOT_FIELD]: honeypot,
          [TURNSTILE_FIELD]: turnstileToken,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error === "Verification failed" && TURNSTILE_ENABLED
          ? "Verification failed. Complete the refreshed challenge and try again."
          : data?.error ?? "Couldn’t save your rating. Please try again.");
        return;
      }

      router.refresh();
      setScores(defaultScores());
      setNotes("");
      setSaved(true);
    } catch {
      setError("Couldn’t confirm your rating was saved. Check the reviews before trying again.");
    } finally {
      setSubmitting(false);
      setTurnstileToken("");
      verification.current?.reset();
    }
  }

  const overall = scores.overall;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 text-[#f4ede2]">
      <HoneypotField />

      <div>
        <label
          htmlFor="rating-username"
          className="font-display text-sm uppercase tracking-[0.18em] text-[#f4ede2] block mb-1.5"
        >
          Username <span className="text-[#9a8d82] tracking-normal lowercase">— required</span>
        </label>
        <input
          id="rating-username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          maxLength={40}
          className="w-full rounded-lg bg-[#120f0d] border border-[#3a322d] p-3 text-sm text-[#f4ede2] placeholder:text-[#6b6058] focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
          placeholder="What should we call you?"
        />
      </div>

      {/* Hero: the gut verdict */}
      <div className="flex items-end gap-4 border-b border-[#2c2521] pb-5">
        <span
          className="font-display leading-[0.8] text-orange-500 tabular-nums"
          style={{ fontSize: "4.5rem" }}
        >
          {overall}
        </span>
        <div className="pb-2">
          <p className="font-display text-2xl uppercase tracking-wide leading-none">
            {RATING_VERDICTS.overall[overall - 1]}
          </p>
          <p className="text-xs uppercase tracking-[0.2em] text-[#9a8d82] mt-1">
            Overall · {overall}/10
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {AXES.map(({ key, label, heat, hero }) => (
          <div key={key}>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="font-display text-sm uppercase tracking-[0.18em] text-[#f4ede2]">
                {heat && <span className="mr-1.5">🔥</span>}
                {label}
              </span>
              <span className="text-xs uppercase tracking-wide text-[#9a8d82]">
                {RATING_VERDICTS[key][scores[key] - 1]}
                <span className="text-[#f4ede2] ml-2 tabular-nums">{scores[key]}</span>
              </span>
            </div>
            <TickScale
              axisKey={key}
              value={scores[key]}
              onChange={(n) => setScore(key, n)}
              heat={heat}
            />
            {hero && (
              <p className="sr-only">Drag or use arrow keys to set your overall score.</p>
            )}
          </div>
        ))}
      </div>

      <div>
        <label
          htmlFor="rating-notes"
          className="font-display text-sm uppercase tracking-[0.18em] text-[#f4ede2] block mb-1.5"
        >
          Notes <span className="text-[#9a8d82] tracking-normal lowercase">— optional</span>
        </label>
        <textarea
          id="rating-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full rounded-lg bg-[#120f0d] border border-[#3a322d] p-3 text-sm text-[#f4ede2] placeholder:text-[#6b6058] focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
          placeholder="Buffalo style, extra crispy, dry-rub..."
        />
      </div>

      <TurnstileWidget ref={verification} onToken={handleToken} theme="dark" size="compact" />

      <div>
        <div aria-live="polite" aria-atomic="true">
          {error && <p className="mb-2 text-red-400 text-sm">{error}</p>}
          {verificationNeeded && (
            <p className="mb-2 text-sm">
              {turnstileToken
                ? "Verification complete. Tap Submit Rating again."
                : "Complete the verification above, then try again. If it doesn’t load, check your connection."}
            </p>
          )}
          {saved && <p className="mb-2 text-green-400 text-sm">Rating saved.</p>}
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-orange-500 text-[#1a1614] py-3 rounded-lg font-display text-lg uppercase tracking-[0.15em] hover:bg-orange-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? "Submitting…" : "Submit Rating"}
        </button>
      </div>
    </form>
  );
}
