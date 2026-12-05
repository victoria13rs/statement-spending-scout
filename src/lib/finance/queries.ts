import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { calculate, transactionSchema, type AnalysisResult } from "./engine";
import { z } from "zod";
export const historyQuery = queryOptions({
  queryKey: ["analyses"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("analyses")
      .select("id,created_at,banks,is_test,saved")
      .eq("saved", true)
      .order("created_at", { ascending: false });
    if (error) throw new Error("Не удалось загрузить анализы. Попробуйте еще раз.");
    return data;
  },
});
export const resultQuery = (id: string) =>
  queryOptions({
    queryKey: ["analysis", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("analyses").select("*").eq("id", id).single();
      if (error) throw new Error("Не удалось открыть анализ. Попробуйте еще раз.");
      const parsed = z
        .object({ transactions: z.array(transactionSchema), tips: z.array(z.string()) })
        .parse(data.result);
      const result: AnalysisResult = { ...calculate(parsed.transactions), tips: parsed.tips };
      const { data: marks, error: markError } = await supabase
        .from("recurring_payments")
        .select("payment_key,choice")
        .eq("analysis_id", id);
      if (markError) throw new Error("Не удалось загрузить отметки.");
      result.recurring = result.recurring.map((r) => {
        const choice = marks.find((m) => m.payment_key === r.key)?.choice;
        return { ...r, choice: choice === "used" || choice === "unused" ? choice : null };
      });
      return { analysis: data, result };
    },
  });
export async function track(
  name: "upload_started" | "upload_error" | "history_opened",
  isTest: boolean,
  details: Record<string, string> = {},
) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  const { error } = await supabase
    .from("events")
    .insert({ name, is_test: isTest, user_id: data.user.id, details });
  if (error) console.error("Event could not be saved", name);
}
