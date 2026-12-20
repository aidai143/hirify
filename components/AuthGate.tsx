"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import { setStorageUser } from "@/lib/storage";
import { getSupabase, isAuthConfigured } from "@/lib/supabase/client";
import { AppShell } from "./AppShell";
import { button, card, segment } from "./ui";

type Props = { demo: boolean };

// Shows the sign-in screen until there is a session, then the app.
export function AuthGate({ demo }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAuthConfigured()) {
      setReady(true);
      return;
    }
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!ready) return <main className="h-dvh bg-bg" />;
  if (!isAuthConfigured()) {
    return (
      <main className="grid h-dvh place-items-center bg-bg p-6 text-center text-ink">
        <p className="max-w-md">
          Вход не настроен. Добавьте NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY в .env.local (локально) или в
          переменные окружения Netlify.
        </p>
      </main>
    );
  }
  if (!session) {
    setStorageUser("");
    return <AuthForm />;
  }
  // Each account gets its own stored interview and history; key remounts the app on account change.
  setStorageUser(session.user.id);
  return (
    <AppShell
      key={session.user.id}
      demo={demo}
      email={session.user.email ?? ""}
      onSignOut={() => void getSupabase().auth.signOut()}
    />
  );
}

function AuthForm() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawError, setRawError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setRawError(null);
    setInfo(null);
    const supabase = getSupabase();
    if (mode === "signin") {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) {
        setError(translate(err.message));
        setRawError(err.message);
      }
    } else {
      const { data, error: err } = await supabase.auth.signUp({ email, password });
      if (err) {
        setError(translate(err.message));
        setRawError(err.message);
      } else if (!data.session) setInfo("Мы отправили письмо для подтверждения. Перейдите по ссылке в нём и войдите.");
    }
    setBusy(false);
  }

  const field =
    "min-h-12 w-full rounded-xl border border-line bg-bg px-4 text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <main className="grid min-h-dvh place-items-center bg-surface p-4">
      <div className={`${card} w-full max-w-md p-6 sm:p-8`}>
        <p className="text-3xl font-bold tracking-tight text-accent">Hirify</p>
        <h1 className="mt-2 text-xl font-bold text-ink">
          {mode === "signin" ? "Войдите, чтобы потренироваться" : "Создайте аккаунт"}
        </h1>
        <div role="tablist" className="mt-4 flex gap-1 rounded-xl bg-surface p-1">
          {(["signin", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
                setRawError(null);
                setInfo(null);
              }}
              className={segment(mode === m)}
            >
              {m === "signin" ? "Вход" : "Регистрация"}
            </button>
          ))}
        </div>
        <p className="mt-1 text-sm text-muted">Тренировочные собеседования с ИИ-HR и разбор каждого ответа.</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
          <label className="text-sm font-medium text-ink" htmlFor="email">
            Эл. почта
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className={field}
          />
          <label className="text-sm font-medium text-ink" htmlFor="password">
            Пароль
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Не короче 6 символов"
            className={field}
          />
          {error ? (
            <div role="alert" className="text-sm text-danger">
              <p>{error}</p>
              {rawError ? <p className="mt-1 text-xs text-muted">Ответ сервера: {rawError}</p> : null}
            </div>
          ) : null}
          {info ? <p className="text-sm text-good">{info}</p> : null}
          <button type="submit" disabled={busy} className={`${button.primary} mt-2 w-full`}>
            {busy ? "Подождите…" : mode === "signin" ? "Войти" : "Зарегистрироваться"}
          </button>
        </form>

      </div>
    </main>
  );
}

function translate(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Неверная почта или пароль.";
  if (m.includes("already registered")) return "Эта почта уже зарегистрирована. Войдите.";
  if (m.includes("email not confirmed")) return "Почта не подтверждена. Проверьте письмо со ссылкой.";
  if (m.includes("password")) return "Пароль слишком короткий или простой (минимум 6 символов).";
  if (m.includes("rate limit")) return "Слишком много попыток. Подождите немного.";
  return "Не получилось. Проверьте данные и попробуйте ещё раз.";
}
