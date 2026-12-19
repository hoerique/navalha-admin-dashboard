import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { CircleAlert, LoaderCircle, LockKeyhole } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/login")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      throw redirect({ to: "/" });
    }
  },
  head: () => ({
    meta: [
      { title: "Entrar · Barbearia Navalha" },
      { name: "description", content: "Acesso restrito ao painel da Barbearia Navalha." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setError(
        signInError.message === "Invalid login credentials"
          ? "E-mail ou senha incorretos."
          : "Não foi possível entrar. Tente novamente.",
      );
      setSubmitting(false);
      return;
    }

    await router.invalidate();
    await router.navigate({ to: "/", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="brand-banner relative overflow-hidden rounded-t-3xl border border-white/10 bg-primary px-8 py-8 text-white">
          <p className="mb-2 text-xs font-bold tracking-[0.2em] text-primary-foreground/70 uppercase">
            Área do proprietário
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-white">
            Barbearia Navalha
          </h1>
          <p className="mt-2 text-sm text-primary-foreground/80">Acesso restrito ao painel.</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-b-3xl border border-t-0 bg-card p-8 text-card-foreground shadow-sm"
        >
          <div className="grid gap-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 rounded-xl"
              placeholder="voce@exemplo.com"
            />
          </div>

          <div className="mt-4 grid gap-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 rounded-xl"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-soft-foreground"
            >
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="mt-6 h-11 w-full rounded-full">
            {submitting ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <LockKeyhole aria-hidden="true" />
            )}
            {submitting ? "Entrando…" : "Entrar"}
          </Button>
        </form>
      </div>
    </main>
  );
}
