import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shell } from "@/components/finance/shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead("Вход", "Войдите по почте, чтобы анализировать выписки и сохранять результаты."),
  component: Auth,
});
function Auth() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user) void navigate({ to: "/" });
  }, [user, navigate]);
  return (
    <Shell>
      <section className="auth-section">
        <div className="section-kicker">
          <span className="status-dot" />
          ЛИЧНЫЙ КАБИНЕТ
        </div>
        <h1>
          Все финансы.
          <br />
          Одна ясная картина.
        </h1>
        <p className="page-description">Войдите в Финансовый помощник по почте.</p>
        <div className="auth-form">
          {sent ? (
            <>
              <span className="auth-symbol">
                <CheckCircle2 />
              </span>
              <h2>Проверьте почту</h2>
              <p>
                Мы отправили ссылку для входа на <strong>{email}</strong>. Если письма нет,
                загляните в папку «Спам».
              </p>
              <Button variant="outline" onClick={() => setSent(false)}>
                Указать другую почту
              </Button>
            </>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const { error: err } = await supabase.auth.signInWithOtp({
                  email,
                  options: { emailRedirectTo: window.location.origin },
                });
                setBusy(false);
                if (err)
                  setError("Не удалось отправить письмо. Проверьте адрес и попробуйте позже.");
                else setSent(true);
              }}
            >
              <span className="auth-symbol">
                <Mail />
              </span>
              <label htmlFor="email">Электронная почта</label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button size="lg" type="submit" disabled={busy}>
                {busy ? "Отправляем письмо…" : "Получить ссылку для входа"}
                <ArrowRight />
              </Button>
              <p>Без пароля. Ссылка для входа придет на вашу почту.</p>
              {error && (
                <div role="alert" className="error-message">
                  {error}
                </div>
              )}
            </form>
          )}
        </div>
        <div className="auth-privacy">
          <ShieldCheck size={16} />
          Ваши выписки видны только вам
        </div>
      </section>
    </Shell>
  );
}
