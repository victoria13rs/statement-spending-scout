import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  ArrowDownToLine,
  Upload,
  FileSpreadsheet,
  Plus,
  X,
  ShieldCheck,
  FlaskConical,
  Check,
  LoaderCircle,
  LockKeyhole,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Shell } from "@/components/finance/shell";
import { useAuth } from "@/lib/auth-context";
import { pageHead } from "@/lib/metadata";
import { parseCsv, CsvError, assertUnique, type Transaction } from "@/lib/finance/engine";
import { track } from "@/lib/finance/queries";
import { analyze } from "@/lib/finance/analysis.functions";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Новый анализ",
      "Объедините CSV-выписки банков, найдите повторяющиеся платежи и составьте ориентир бюджета.",
    ),
  component: NewAnalysis,
});
type Uploaded = {
  id: string;
  file: File;
  bank: string;
  text: string;
  fingerprint: string;
  transactions: Transaction[];
};
function NewAnalysis() {
  const { user } = useAuth();
  const [files, setFiles] = useState<Uploaded[]>([]);
  const [isTest, setIsTest] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const run = useServerFn(analyze);
  const navigate = useNavigate();
  async function addFiles(selected: FileList | null) {
    if (!selected) return;
    setError("");
    const next = [...files];
    for (const file of Array.from(selected)) {
      await track("upload_started", isTest, { filename: file.name });
      try {
        const bytes = await file.arrayBuffer();
        let text = "";
        try {
          text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          text = new TextDecoder("windows-1251").decode(bytes);
        }
        const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)))
          .map((x) => x.toString(16).padStart(2, "0"))
          .join("");
        assertUnique(
          fingerprint,
          next.map((f) => f.fingerprint),
        );
        const transactions = parseCsv(text, file.name, "Банк");
        next.push({ id: crypto.randomUUID(), file, text, fingerprint, transactions, bank: "" });
      } catch (e) {
        const message =
          e instanceof CsvError
            ? e.message
            : "Не удалось прочитать файл. Проверьте формат и кодировку CSV.";
        setError(message);
        await track("upload_error", isTest, { type: e instanceof CsvError ? e.code : "encoding" });
      }
    }
    setFiles(next);
    if (input.current) input.current.value = "";
  }
  async function submit() {
    setError("");
    if (files.some((f) => !f.bank.trim())) {
      setError("Укажите название банка для каждой выписки.");
      return;
    }
    setBusy(true);
    try {
      setPhase("ИИ распределяет расходы и ищет повторения…");
      const result = await run({
        data: {
          transactions: files.flatMap((f) =>
            f.transactions.map((t) => ({ ...t, bank: f.bank.trim() })),
          ),
          isTest,
        },
      });
      setPhase("Подготавливаем результат…");
      const { data: id, error: err } = await supabase.rpc("create_analysis", {
        p_result: JSON.parse(JSON.stringify(result)) as Json,
        p_uploads: files.map((f) => ({
          bank: f.bank.trim(),
          filename: f.file.name,
          fingerprint: f.fingerprint,
        })),
        p_is_test: isTest,
      });
      if (err || !id) throw new Error("Не удалось сохранить данные анализа. Попробуйте еще раз.");
      await navigate({ to: "/result/$id", params: { id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось выполнить анализ. Попробуйте еще раз.");
    } finally {
      setBusy(false);
    }
  }
  function downloadExample() {
    const text =
      "\uFEFFДата;Сумма;Описание\n01.09.2026;-299;Яндекс Музыка\n03.09.2026;-450;Кофейня\n10.09.2026;-3200;Продукты\n01.10.2026;-399;Яндекс Музыка\n03.10.2026;-480;Кофейня\n10.10.2026;-3800;Продукты\n01.11.2026;-399;Яндекс Музыка\n03.11.2026;-490;Кофейня\n10.11.2026;-4500;Продукты";
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "Пример_выписки.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Shell>
      <div className="page-heading">
        <div>
          <div className="section-kicker">
            <span className="status-dot" />
            ВАШИ ФИНАНСЫ, БЕЗ ЛИШНЕГО ШУМА
          </div>
          <h1>Новый анализ</h1>
          <p className="page-description">Все расходы из разных банков — в одной картине.</p>
        </div>
        <span className="step-label">
          ШАГ <strong>01</strong>
          <span>/ 02</span>
        </span>
      </div>
      <div className="analysis-grid">
        <section className="upload-section">
          <div className="section-title">
            <span className="number-label">1</span>
            <h2>Загрузите выписки</h2>
            <span className="format-tag">CSV</span>
          </div>
          <p className="section-description">Один или несколько файлов из ваших банков.</p>
          <input
            ref={input}
            type="file"
            accept=".csv,text/csv"
            multiple
            className="sr-only"
            aria-label="Загрузить CSV-выписки"
            onChange={(e) => void addFiles(e.target.files)}
          />
          <div
            className={`dropzone ${dragging ? "is-dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (!busy) void addFiles(e.dataTransfer.files);
            }}
          >
            <div className="upload-art">
              <span className="paper-back" />
              <span className="paper-front">
                <FileSpreadsheet size={31} />
                <span>CSV</span>
                <i />
                <i />
              </span>
              <span className="upload-bubble">
                <Upload size={19} />
              </span>
            </div>
            <h3>Перетащите выписки сюда</h3>
            <p>или выберите файлы на устройстве</p>
            <Button variant="outline" onClick={() => input.current?.click()} disabled={busy}>
              <Plus />
              Выбрать файлы
            </Button>
            <span className="drop-caption">CSV · Можно загрузить несколько файлов</span>
          </div>
          {files.length > 0 && (
            <div className="uploaded-list">
              {files.map((f, i) => (
                <div className="uploaded-file" key={f.id}>
                  <span className="file-symbol">
                    <FileSpreadsheet />
                  </span>
                  <div className="file-detail">
                    <strong>{f.file.name}</strong>
                    <span>
                      {f.transactions.length} операций · {(f.file.size / 1024).toFixed(1)} КБ
                    </span>
                    <label htmlFor={f.id}>Название банка</label>
                    <Input
                      id={f.id}
                      placeholder="Например, Т-Банк"
                      value={f.bank}
                      disabled={busy}
                      onChange={(e) =>
                        setFiles((old) =>
                          old.map((x, j) => (j === i ? { ...x, bank: e.target.value } : x)),
                        )
                      }
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Убрать файл"
                    aria-label={`Убрать ${f.file.name}`}
                    disabled={busy}
                    onClick={() => setFiles((old) => old.filter((x) => x.id !== f.id))}
                  >
                    <X />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <div className="test-option">
            <Checkbox
              id="test-data"
              checked={isTest}
              disabled={busy}
              onCheckedChange={(v) => setIsTest(v === true)}
            />
            <label htmlFor="test-data">
              <strong>
                Учебные данные
                <span className="test-tag">
                  <FlaskConical size={12} />
                  Тестовый режим
                </span>
              </strong>
              <span>Этот анализ будет отмечен как учебный.</span>
            </label>
          </div>
          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}
          <div className="upload-actions">
            {user ? (
              <Button size="lg" onClick={() => void submit()} disabled={busy || !files.length}>
                {busy ? <LoaderCircle className="animate-spin" /> : null}
                {busy ? "Анализируем…" : error ? "Попробовать еще раз" : "Проанализировать расходы"}
                {!busy && <ArrowRight />}
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link to="/auth">
                  Войти и проанализировать
                  <ArrowRight />
                </Link>
              </Button>
            )}
            <span>
              <LockKeyhole size={13} />
              Без подключения к банкам
            </span>
          </div>
          {busy && (
            <p className="progress-message" role="status">
              {phase} Это может занять несколько минут.
            </p>
          )}
        </section>
        <aside className="format-section">
          <div className="section-title">
            <FileSpreadsheet size={19} />
            <h2>Формат выписки</h2>
          </div>
          <p className="section-description">Три обязательных столбца в CSV-файле:</p>
          <div className="csv-preview">
            <div className="csv-header">
              <span className="tiny-dot" />
              <span className="tiny-dot" />
              <span className="tiny-dot" />
              <span>выписка.csv</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Сумма</th>
                  <th>Описание</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>01.11.2026</td>
                  <td>−399</td>
                  <td>Музыка</td>
                </tr>
                <tr>
                  <td>03.11.2026</td>
                  <td>−490</td>
                  <td>Кофейня</td>
                </tr>
                <tr>
                  <td>10.11.2026</td>
                  <td>−4 500</td>
                  <td>Продукты</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="amount-note">
            <span>−</span>Отрицательная сумма — это расход.
          </p>
          <Button variant="link" className="download-example" onClick={downloadExample}>
            <ArrowDownToLine />
            Скачать пример CSV
          </Button>
          <div className="data-note">
            <span className="note-icon">
              <ShieldCheck />
            </span>
            <h3>Ваши данные остаются вашими</h3>
            <p>Никакого доступа к счетам и картам. Только те выписки, которые вы выбрали.</p>
            <div>
              <Check size={14} />
              Личный доступ к анализам
            </div>
            <div>
              <Check size={14} />
              Вход по ссылке из письма
            </div>
          </div>
        </aside>
      </div>
      <div className="next-step">
        <span className="number-label">2</span>
        <div>
          <h3>Ваша финансовая картина</h3>
          <p>Расходы по категориям · Повторяющиеся платежи · Ориентир бюджета</p>
        </div>
        <ChevronRight size={20} />
      </div>
    </Shell>
  );
}
