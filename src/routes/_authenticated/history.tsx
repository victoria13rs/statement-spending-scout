import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { History, ArrowUpRight, Plus, CalendarDays } from "lucide-react";
import { Shell } from "@/components/finance/shell";
import { Button } from "@/components/ui/button";
import { historyQuery, track } from "@/lib/finance/queries";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/_authenticated/history")({
  head: () => pageHead("Мои анализы", "Сохраненные анализы расходов и ваши отметки о подписках."),
  loader: ({ context }) => context.queryClient.ensureQueryData(historyQuery),
  component: HistoryPage,
});
function HistoryPage() {
  const { data } = useSuspenseQuery(historyQuery);
  useEffect(() => {
    void track("history_opened", false);
  }, []);
  return (
    <Shell>
      <div className="page-heading">
        <div>
          <div className="section-kicker">ЛИЧНЫЙ АРХИВ</div>
          <h1>Мои анализы</h1>
          <p className="page-description">Ваши расходы, выводы и решения — в одном месте.</p>
        </div>
        <Button asChild>
          <Link to="/">
            <Plus />
            Новый анализ
          </Link>
        </Button>
      </div>
      {data.length === 0 ? (
        <div className="empty-history">
          <History size={36} />
          <h2>Здесь будут ваши анализы</h2>
          <p>Сохраните первый анализ, чтобы вернуться к нему позже.</p>
          <Button asChild>
            <Link to="/">
              Создать анализ
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="history-list">
          {data.map((a) => (
            <Link key={a.id} to="/result/$id" params={{ id: a.id }} className="history-item">
              <span className="file-symbol">
                <CalendarDays />
              </span>
              <div>
                <h3>Анализ от {new Date(a.created_at).toLocaleDateString("ru-RU")}</h3>
                <p>{a.banks.join(" · ")}</p>
              </div>
              {a.is_test && <span className="test-badge">Учебные данные</span>}
              <ArrowUpRight size={20} />
            </Link>
          ))}
        </div>
      )}
    </Shell>
  );
}
