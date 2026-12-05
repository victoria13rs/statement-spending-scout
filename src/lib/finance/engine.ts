import Papa from "papaparse";
import { z } from "zod";
export const categories = [
  "еда",
  "кафе и доставка",
  "транспорт и такси",
  "подписки",
  "покупки",
  "коммунальные платежи",
  "переводы",
  "другое",
] as const;
export const transactionSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  amount: z.number().finite(),
  description: z.string().min(1),
  bank: z.string().min(1),
  category: z.enum(categories).default("другое"),
  service: z.string().default(""),
});
export type Transaction = z.infer<typeof transactionSchema>;
export type Recurring = {
  key: string;
  name: string;
  bank: string;
  monthly: number;
  months: number;
  total: number;
  labels: string[];
  choice: "used" | "unused" | null;
};
export class CsvError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function assertUnique(fingerprint: string, existing: string[]) {
  if (existing.includes(fingerprint))
    throw new CsvError("duplicate", "Тот же файл уже загружен в этот анализ.");
}
export function parseCsv(text: string, filename: string, bank: string): Transaction[] {
  if (!filename.toLowerCase().endsWith(".csv"))
    throw new CsvError("format", "Файл должен быть в формате CSV.");
  if (!text.trim()) throw new CsvError("empty", "Файл пустой. Выберите другую выписку.");
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  const missing = ["Дата", "Сумма", "Описание"].filter((h) => !parsed.meta.fields?.includes(h));
  if (missing.length) throw new CsvError("columns", `Нет нужных столбцов: ${missing.join(", ")}.`);
  if (parsed.errors.length)
    throw new CsvError(
      "invalid",
      "Не удалось прочитать CSV. Проверьте разделители и строки файла.",
    );
  const rows = parsed.data.map((r, i) => {
    const raw = (r["Дата"] ?? "").trim();
    const parts = raw.match(/^(\d{2})[./](\d{2})[./](\d{4})$/);
    const date = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : raw.slice(0, 10);
    const amount = Number((r["Сумма"] ?? "").replace(/[\s₽]/g, "").replace(",", "."));
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(amount) ||
      !(r["Сумма"] ?? "").trim() ||
      !(r["Описание"] ?? "").trim() ||
      Number.isNaN(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      throw new CsvError("invalid", `Проверьте дату, сумму и описание в строке ${i + 2}.`);
    return {
      date,
      amount,
      description: (r["Описание"] ?? "").trim(),
      bank,
      category: "другое" as const,
      service: "",
    };
  });
  if (!rows.some((r) => r.amount < 0))
    throw new CsvError(
      "no_expenses",
      "В файле нет ни одного расхода. Расходы должны быть отрицательными.",
    );
  return rows;
}
export function calculate(transactions: Transaction[]) {
  const expenses = transactions.filter((t) => t.amount < 0);
  const months = [...new Set(transactions.map((t) => t.date.slice(0, 7)))].sort();
  const latest = months.at(-1) ?? "";
  const monthly = months.map((month) => ({
    month,
    total: expenses.filter((t) => t.date.startsWith(month)).reduce((a, t) => a - t.amount, 0),
    banks: [...new Set(transactions.map((t) => t.bank))].map((bank) => ({
      bank,
      total: expenses
        .filter((t) => t.bank === bank && t.date.startsWith(month))
        .reduce((a, t) => a - t.amount, 0),
    })),
  }));
  const budgets = categories.map((category) => {
    const rows = expenses.filter((t) => t.category === category);
    const total = rows.reduce((a, t) => a - t.amount, 0);
    const last = rows.filter((t) => t.date.startsWith(latest)).reduce((a, t) => a - t.amount, 0);
    return {
      category,
      total,
      average: total / Math.max(months.length, 1),
      last,
      difference: last - total / Math.max(months.length, 1),
    };
  });
  const groups = new Map<string, Transaction[]>();
  for (const t of expenses) {
    const key = t.description.toLocaleLowerCase("ru").replace(/\s+/g, " ").trim();
    const group = groups.get(key) ?? [];
    group.push(t);
    groups.set(key, group);
  }
  const recurring: Recurring[] = [];
  const services = new Map<string, string>();
  for (const [description, group] of groups) {
    // Similar amounts: at most 50% difference, allowing a 299 → 399 price increase.
    const clusters: Transaction[][] = [];
    for (const t of [...group].sort((a, b) => Math.abs(a.amount) - Math.abs(b.amount))) {
      const cluster = clusters.find((c) => Math.abs(t.amount) <= Math.abs(c[0]?.amount ?? 0) * 1.5);
      if (cluster) cluster.push(t);
      else clusters.push([t]);
    }
    clusters.forEach((rows, index) => {
      const distinct = new Set(rows.map((t) => t.date.slice(0, 7)));
      if (distinct.size < 2) return;
      const sorted = rows.sort((a, b) => a.date.localeCompare(b.date));
      const first = sorted[0];
      const last = sorted.at(-1);
      if (!first || !last) return;
      const key = `${description}:${index}`;
      const currentMonth = last.date.slice(0, 7);
      const labels: string[] = [];
      if (Math.abs(last.amount) > Math.abs(first.amount))
        labels.push(`Подорожала: было ${money(-first.amount)}, стало ${money(-last.amount)}`);
      recurring.push({
        key,
        name: first.description,
        bank: [...new Set(rows.map((t) => t.bank))].join(", "),
        monthly: rows
          .filter((t) => t.date.startsWith(currentMonth))
          .reduce((a, t) => a - t.amount, 0),
        months: distinct.size,
        total: rows.reduce((a, t) => a - t.amount, 0),
        labels,
        choice: null,
      });
      services.set(key, first.service);
    });
  }
  for (const r of recurring) {
    const type = services.get(r.key);
    if (!type) continue;
    const peers = recurring.filter((p) => p.key !== r.key && services.get(p.key) === type);
    if (peers.length)
      r.labels.push(`Похожая подписка: ${[r.name, ...peers.map((p) => p.name)].join(" и ")}`);
  }
  const small = expenses.filter(
    (t) =>
      t.date.startsWith(latest) &&
      -t.amount <= 500 &&
      ["кафе и доставка", "покупки"].includes(t.category),
  );
  return {
    transactions,
    months,
    monthly,
    budgets,
    recurring,
    total: expenses.reduce((a, t) => a - t.amount, 0),
    small: { count: small.length, total: small.reduce((a, t) => a - t.amount, 0) },
    tips: [] as string[],
  };
}
export type AnalysisResult = ReturnType<typeof calculate>;
export const money = (value: number) =>
  `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value)} ₽`;
export const monthLabel = (month: string) =>
  new Date(`${month}-01T12:00:00`).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
export function savings(rows: Recurring[]) {
  const monthly = rows.filter((r) => r.choice === "unused").reduce((a, r) => a + r.monthly, 0);
  return { monthly, yearly: monthly * 12 };
}
