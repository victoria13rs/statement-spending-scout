import { describe, it, expect } from "vitest";
import { calculate, parseCsv, savings, assertUnique, type Transaction } from "@/lib/finance/engine";
const t = (
  date: string,
  amount: number,
  bank = "Банк А",
  description = "Музыка",
  category: Transaction["category"] = "подписки",
  service = "музыка",
): Transaction => ({ date, amount, bank, description, category, service });
describe("Financial rules", () => {
  it("rejects the same file fingerprint in one analysis", () =>
    expect(() => assertUnique("abc", ["abc"])).toThrow("Тот же файл уже загружен"));
  it("allows distinct files", () => expect(() => assertUnique("def", ["abc"])).not.toThrow());
  it("negative amounts are expenses", () =>
    expect(calculate([t("2026-01-01", -299), t("2026-01-02", 1000)]).total).toBe(299));
  it("repeats in two distinct months across banks", () =>
    expect(
      calculate([t("2026-01-01", -299), t("2026-02-01", -399, "Банк Б")]).recurring[0]?.months,
    ).toBe(2));
  it("same-month purchases are not recurring", () =>
    expect(calculate([t("2026-01-01", -299), t("2026-01-02", -299)]).recurring).toHaveLength(0));
  it("increases from first to last payment", () =>
    expect(
      calculate([t("2026-01-01", -299), t("2026-02-01", -399)]).recurring[0]?.labels,
    ).toContain("Подорожала: было 299 ₽, стало 399 ₽"));
  it("same service marks both subscriptions", () => {
    const r = calculate([
      t("2026-01-01", -299),
      t("2026-02-01", -299),
      t("2026-01-01", -199, "Банк Б", "VK"),
      t("2026-02-01", -199, "Банк Б", "VK"),
    ]).recurring;
    expect(r.every((x) => x.labels.some((l) => l.startsWith("Похожая подписка")))).toBe(true);
    expect(r).toHaveLength(2);
  });
  it("savings only include unused payments", () => {
    const r = calculate([t("2026-01-01", -299), t("2026-02-01", -299)]).recurring;
    expect(savings(r).monthly).toBe(0);
    expect(savings(r.map((x) => ({ ...x, choice: "unused" })))).toEqual({
      monthly: 299,
      yearly: 3588,
    });
  });
  it("small costs include 500 but not 501 and only two categories", () =>
    expect(
      calculate([
        t("2026-01-01", -500, "А", "Кофе", "кафе и доставка"),
        t("2026-01-02", -501, "А", "Кофе", "кафе и доставка"),
        t("2026-01-02", -100, "А", "Еда", "еда"),
      ]).small,
    ).toEqual({ count: 1, total: 500 }));
  it("averages include zero-spend months", () =>
    expect(
      calculate([t("2026-01-01", -600), t("2026-02-01", -100, "А", "Еда", "еда")]).budgets.find(
        (b) => b.category === "подписки",
      )?.average,
    ).toBe(300));
  it("reports empty CSV", () => expect(() => parseCsv("", "a.csv", "А")).toThrow("Файл пустой"));
  it("requires CSV extension", () =>
    expect(() => parseCsv("x", "a.xlsx", "А")).toThrow("формате CSV"));
  it("names missing columns", () =>
    expect(() => parseCsv("Дата,Описание\n2026-01-01,Кофе", "a.csv", "А")).toThrow("Сумма"));
  it("rejects no expenses", () =>
    expect(() => parseCsv("Дата,Сумма,Описание\n2026-01-01,100,Зарплата", "a.csv", "А")).toThrow(
      "ни одного расхода",
    ));
  it("parses semicolon and decimal comma", () =>
    expect(
      parseCsv("Дата;Сумма;Описание\n01.01.2026;-299,50;Музыка", "a.csv", "А")[0]?.amount,
    ).toBe(-299.5));
});
