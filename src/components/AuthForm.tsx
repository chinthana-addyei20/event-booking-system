"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";
import { btnPrimary, inputClass, labelClass } from "@/lib/ui";

export default function AuthForm({ mode, defaultEmail, defaultPassword }: { mode: "login" | "signup"; defaultEmail?: string; defaultPassword?: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setError(null);
    setLoading(true);
    try {
      await apiFetch(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      router.push("/");
      router.refresh(); // re-render the navbar with the logged-in user
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4 rounded-lg border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-semibold">{mode === "login" ? "Log in" : "Create your account"}</h1>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {mode === "signup" && (
        <div>
          <label className={labelClass} htmlFor="name">
            Name
          </label>
          <input id="name" name="name" required className={inputClass} />
        </div>
      )}
      <div>
        <label className={labelClass} htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" defaultValue={defaultEmail} required className={inputClass} />
      </div>
      <div>
        <label className={labelClass} htmlFor="password">
          Password
        </label>
        <input id="password" name="password" type="password" defaultValue={defaultPassword ?? undefined} required minLength={mode === "signup" ? 8 : 1} className={inputClass} />
      </div>
      {mode === "signup" && (
        <div>
          <label className={labelClass} htmlFor="role">
            I want to
          </label>
          <select id="role" name="role" className={inputClass} defaultValue="ATTENDEE">
            <option value="ATTENDEE">Book events (attendee)</option>
            <option value="ORGANIZER">Create events (organizer)</option>
          </select>
        </div>
      )}
      <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
        {loading ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}
      </button>
    </form>
  );
}
