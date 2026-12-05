import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  Plus,
  History,
  LogOut,
  ShieldCheck,
  Mail,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import type { ReactNode } from "react";
export function Shell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const query = useQueryClient();
  async function logout() {
    await query.cancelQueries();
    query.clear();
    const { error } = await supabase.auth.signOut();
    if (!error) await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <ChartNoAxesCombined size={24} />
          </span>
          <span>
            Финансовый
            <br />
            помощник<span className="brand-caption">ПОРЯДОК В ВАШИХ ФИНАНСАХ</span>
          </span>
        </Link>
        <div className="nav-caption">ЛИЧНЫЙ КАБИНЕТ</div>
        <nav className="main-nav">
          <Button asChild variant={path === "/" ? "secondary" : "ghost"}>
            <Link to="/">
              <Plus />
              Новый анализ
            </Link>
          </Button>
          <Button asChild variant={path === "/history" ? "secondary" : "ghost"}>
            <Link to="/history">
              <History />
              Мои анализы
            </Link>
          </Button>
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-note">
            <ShieldCheck size={20} />
            <div>
              <strong>Только ваши данные</strong>
              <p>
                Выписки и анализы доступны
                <br />
                только вам.
              </p>
            </div>
          </div>
          <div className="account">
            <span className="account-icon">
              <Mail size={17} />
            </span>
            <div>
              <strong>{user ? "Личный кабинет" : "Добро пожаловать"}</strong>
              <span>{user?.email ?? "Войдите, чтобы сохранить анализ"}</span>
            </div>
            {user ? (
              <Button title="Выйти" aria-label="Выйти" variant="ghost" size="icon" onClick={logout}>
                <LogOut />
              </Button>
            ) : (
              <Button asChild variant="ghost" size="icon" aria-label="Войти">
                <Link to="/auth">
                  <ArrowUpRight />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Личный кабинет</span>
            <ChevronRight size={14} />
            <strong>
              {path === "/history"
                ? "Мои анализы"
                : path === "/auth"
                  ? "Вход"
                  : path.startsWith("/result")
                    ? "Результат анализа"
                    : "Новый анализ"}
            </strong>
          </div>
          <span className="private-badge">
            <ShieldCheck size={14} />
            Личные финансы под контролем
          </span>
        </header>
        <main className="workspace">{children}</main>
        <footer className="page-footer">
          <span>© 2026 Финансовый помощник</span>
          <span>
            <ShieldCheck size={13} />
            Ваши данные защищены
          </span>
        </footer>
      </div>
    </div>
  );
}
