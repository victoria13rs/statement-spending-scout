import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import {
  Wallet,
  Repeat2,
  ChartNoAxesCombined,
  Scissors,
  Lightbulb,
  Save,
  Check,
  ArrowLeft,
  Info,
  ShoppingBag,
  TrendingUp,
  FlaskConical,
} from "lucide-react";
import { toast } from "sonner";
import { Shell } from "@/components/finance/shell";
import { Button } from "@/components/ui/button";
import { resultQuery } from "@/lib/finance/queries";
import { money, monthLabel, savings } from "@/lib/finance/engine";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/_authenticated/result/$id")({
  head: () =>
    pageHead(
      "Результат анализа",
      "Расходы по банкам и категориям, повторяющиеся платежи и ориентир бюджета.",
    ),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(resultQuery(params.id)),
  component: ResultPage,
});
function ResultPage() {
  const { id } = Route.useParams();
  const query = useQueryClient();
  const { data } = useSuspenseQuery(resultQuery(id));
  const { result, analysis } = data;
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const saved = savings(result.recurring);
  const latest = result.months.at(-1) ?? "";
  const banks = analysis.banks;
  const chartData = result.monthly.map((m) => ({
    name: monthLabel(m.month).replace(" г.", ""),
    ...Object.fromEntries(
      banks.map((bank, i) => [`bank_${i}`, m.banks.find((b) => b.bank === bank)?.total ?? 0]),
    ),
  }));
  async function mark(key: string, choice: "used" | "unused") {
    setPending(key);
    setError("");
    const { error: err } = await supabase.rpc("mark_payment", {
      p_analysis: id,
      p_key: key,
      p_choice: choice,
    });
    if (err) {
      setError("Не удалось сохранить отметку. Попробуйте еще раз.");
    } else {
      query.setQueryData(resultQuery(id).queryKey, {
        ...data,
        result: {
          ...result,
          recurring: result.recurring.map((r) => (r.key === key ? { ...r, choice } : r)),
        },
      });
      toast.success("Отметка сохранена");
    }
    setPending("");
  }
  async function save() {
    setPending("save");
    setError("");
    const { error: err } = await supabase.rpc("save_analysis", { p_analysis: id });
    if (err) {
      setError("Не удалось сохранить анализ. Попробуйте еще раз.");
    } else {
      query.setQueryData(resultQuery(id).queryKey, {
        ...data,
        analysis: { ...analysis, saved: true },
      });
      await query.invalidateQueries({ queryKey: ["analyses"] });
      toast.success("Анализ сохранен");
    }
    setPending("");
  }
  return (
    <Shell>
      <div className="page-heading result-heading">
        <div>
          <div className="section-kicker">
            <span className="status-dot" />
            АНАЛИЗ ГОТОВ
          </div>
          <h1>Ваша финансовая картина</h1>
          <div className="result-meta">
            <span>{banks.join(" · ")}</span>
            <span>{result.months.length} мес.</span>
            <span>{new Date(analysis.created_at).toLocaleDateString("ru-RU")}</span>
          </div>
        </div>
        {analysis.is_test && (
          <span className="test-badge">
            <FlaskConical size={13} />
            Учебные данные
          </span>
        )}
      </div>
      <div className="summary-grid">
        <div className="summary-stat">
          <span>
            <Wallet size={15} />
            Расходы за весь период
          </span>
          <strong>{money(result.total)}</strong>
          <p>{result.transactions.filter((t) => t.amount < 0).length} расходных операций</p>
        </div>
        <div className="summary-stat">
          <span>
            <Repeat2 size={15} />
            Повторяющиеся платежи
          </span>
          <strong>{result.recurring.length}</strong>
          <p>За два и более месяца</p>
        </div>
        <div className="summary-stat savings-stat">
          <span>
            <Scissors size={15} />
            Можно сэкономить
          </span>
          <strong>{money(saved.monthly)}</strong>
          <p>В месяц по вашим отметкам</p>
        </div>
      </div>
      <section className="result-section">
        <h2>
          <ChartNoAxesCombined />
          Общая картина
        </h2>
        <p className="section-description">Расходы по месяцам и банкам.</p>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 5, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                dy={7}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                tickFormatter={(v) => `${Math.round(Number(v) / 1000)} тыс.`}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                formatter={(value, name) => [money(Number(value)), String(name)]}
              />
              {banks.map((bank, i) => (
                <Bar
                  key={bank}
                  dataKey={`bank_${i}`}
                  name={bank}
                  fill={`var(--chart-${(i % 5) + 1})`}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={42}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bank-legend">
          {banks.map((bank, i) => (
            <span key={bank}>
              <i className={`bank-dot bank-dot-${i % 5}`} />
              {bank}
            </span>
          ))}
        </div>
        <div className="table-scroll">
          <table className="budget-table">
            <thead>
              <tr>
                <th>Месяц</th>
                {banks.map((bank) => (
                  <th key={bank}>{bank}</th>
                ))}
                <th>Всего</th>
              </tr>
            </thead>
            <tbody>
              {result.monthly.map((m) => (
                <tr key={m.month}>
                  <td>{monthLabel(m.month)}</td>
                  {banks.map((bank) => (
                    <td key={bank}>{money(m.banks.find((b) => b.bank === bank)?.total ?? 0)}</td>
                  ))}
                  <td>{money(m.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="result-section">
        <h2>
          <Wallet />
          Расходы по категориям
        </h2>
        <p className="section-description">Категории определены ИИ по описаниям операций.</p>
        <table className="budget-table">
          <thead>
            <tr>
              <th>Категория</th>
              <th>Доля</th>
              <th>За весь период</th>
            </tr>
          </thead>
          <tbody>
            {result.budgets.map((b) => (
              <tr key={b.category}>
                <td>
                  <span className="category-label">
                    <i className="category-dot" />
                    {b.category}
                  </span>
                </td>
                <td>
                  {Math.round((b.total / Math.max(1, result.total)) * 100)}%
                  <span className="category-track">
                    <progress value={b.total} max={Math.max(1, result.total)} />
                  </span>
                </td>
                <td>{money(b.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="result-section">
        <h2>
          <Repeat2 />
          Возможно, лишние расходы
        </h2>
        <p className="section-description">
          Повторяющиеся платежи — повод присмотреться, а не обязательно отказаться.
        </p>
        {result.recurring.length === 0 ? (
          <p className="empty-message">Повторяющихся платежей за два разных месяца не найдено.</p>
        ) : (
          <div className="recurring-list">
            {result.recurring.map((r) => (
              <article className="recurring-item" key={r.key}>
                <div className="recurring-main">
                  <div>
                    <h3>{r.name}</h3>
                    <p>
                      {r.bank}
                      <br />
                      {r.months} мес. списаний · Всего {money(r.total)}
                    </p>
                  </div>
                  <div className="recurring-price">
                    {money(r.monthly)}
                    <span>в месяц</span>
                  </div>
                </div>
                {r.labels.length > 0 && (
                  <div className="payment-labels">
                    {r.labels.map((l) => (
                      <span className="payment-label" key={l}>
                        {l}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mark-buttons">
                  <Button
                    variant={r.choice === "used" ? "secondary" : "outline"}
                    disabled={!!pending}
                    onClick={() => void mark(r.key, "used")}
                  >
                    {r.choice === "used" && <Check />}Пользуюсь
                  </Button>
                  <Button
                    variant={r.choice === "unused" ? "secondary" : "outline"}
                    disabled={!!pending}
                    onClick={() => void mark(r.key, "unused")}
                  >
                    {r.choice === "unused" && <Check />}Не пользуюсь
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="savings-band">
          <h3>Можно сэкономить: {money(saved.monthly)} в месяц</h3>
          <p>{money(saved.yearly)} в год · Только платежи, отмеченные «Не пользуюсь».</p>
          {result.recurring.some((r) => r.choice === "unused") ? (
            <ul>
              {result.recurring
                .filter((r) => r.choice === "unused")
                .map((r) => (
                  <li key={r.key}>
                    <span>{r.name}</span>
                    <strong>{money(r.monthly)}</strong>
                  </li>
                ))}
            </ul>
          ) : (
            <p>Пока нет платежей, от которых вы решили отказаться.</p>
          )}
        </div>
      </section>
      <section className="result-section">
        <h2>
          <TrendingUp />
          Где можно урезать
        </h2>
        <p className="section-description">
          {monthLabel(latest)}: категории с расходами выше среднего.
        </p>
        {result.budgets
          .filter((b) => b.difference > 0.01)
          .map((b) => (
            <div className="cut-row" key={b.category}>
              <span>{b.category}</span>
              <strong>+{money(b.difference)}</strong>
            </div>
          ))}
        {!result.budgets.some((b) => b.difference > 0.01) && (
          <p className="empty-message">
            В последнем месяце расходы по категориям не превышают средние.
          </p>
        )}
        <div className="small-spending">
          <ShoppingBag size={23} />
          <div>
            <strong>
              Частые мелкие траты: {result.small.count} покупок на {money(result.small.total)}
            </strong>
            <p>До 500 ₽ за покупку · Кафе и доставка, покупки · {monthLabel(latest)}</p>
          </div>
        </div>
      </section>
      <section className="result-section">
        <h2>
          <Lightbulb />
          Ориентир на следующий месяц
        </h2>
        <p className="section-description">
          Рекомендуемые лимиты — средние расходы за все загруженные месяцы.
        </p>
        <table className="budget-table">
          <thead>
            <tr>
              <th>Категория</th>
              <th>Лимит на месяц</th>
            </tr>
          </thead>
          <tbody>
            {result.budgets.map((b) => (
              <tr key={b.category}>
                <td>
                  <span className="category-label">{b.category}</span>
                </td>
                <td>{money(b.average)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="advice-list">
          {result.tips.map((tip, i) => (
            <div className="advice-row" key={i}>
              <span className="number-label">{i + 1}</span>
              <p>{tip}</p>
            </div>
          ))}
        </div>
        <p className="disclaimer">
          <Info size={13} />
          Это подсказка, а не финансовая консультация. Решение принимаете вы.
        </p>
      </section>
      {error && (
        <div role="alert" className="error-message">
          {error}
        </div>
      )}
      <div className="result-actions">
        <Button asChild variant="ghost">
          <Link to="/">
            <ArrowLeft />
            Новый анализ
          </Link>
        </Button>
        <Button size="lg" onClick={() => void save()} disabled={!!pending || analysis.saved}>
          {analysis.saved ? <Check /> : <Save />}
          {analysis.saved ? "Анализ сохранен" : error ? "Попробовать еще раз" : "Сохранить анализ"}
        </Button>
      </div>
    </Shell>
  );
}
