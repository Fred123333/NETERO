import type { createClient } from "@/lib/supabase/server";

type DbClient = Awaited<ReturnType<typeof createClient>>;

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface CostEstimate {
  costUsd: number;
  credits: number;
}

function creditUnit(): number {
  const raw = Number(process.env.NETERO_CREDIT_USD);
  return Number.isFinite(raw) && raw > 0 ? raw : 0.01;
}

async function modelRates(
  supabase: DbClient,
  model: string
): Promise<{ inputCost: number; outputCost: number }> {
  try {
    const { data } = await supabase
      .from("ai_models")
      .select("input_cost, output_cost")
      .eq("id", model)
      .maybeSingle();
    const row = data as { input_cost?: number | string; output_cost?: number | string } | null;
    return {
      inputCost: Number(row?.input_cost ?? 0) || 0,
      outputCost: Number(row?.output_cost ?? 0) || 0,
    };
  } catch {
    return { inputCost: 0, outputCost: 0 };
  }
}

export async function estimateCost(
  supabase: DbClient,
  model: string,
  usage: TokenUsage
): Promise<CostEstimate> {
  const { inputCost, outputCost } = await modelRates(supabase, model);
  const costUsd =
    (usage.inputTokens / 1_000_000) * inputCost + (usage.outputTokens / 1_000_000) * outputCost;
  const credits = costUsd > 0 ? Math.ceil(costUsd / creditUnit()) : 0;
  return { costUsd: Number(costUsd.toFixed(4)), credits };
}

export async function estimateReservation(
  supabase: DbClient,
  model: string,
  fileCount: number
): Promise<CostEstimate> {
  const inputTokens = 1_000 + Math.max(0, fileCount) * 400;
  const outputTokens = Math.max(0, fileCount) * 800;
  return estimateCost(supabase, model, { inputTokens, outputTokens });
}

export async function reserveCredits(
  supabase: DbClient,
  userId: string,
  amount: number
): Promise<boolean> {
  if (amount <= 0) return true;
  const { data, error } = await supabase.rpc("reserve_credits", {
    p_user_id: userId,
    p_amount: amount,
  });
  if (error) throw new Error(`Réservation de crédits impossible : ${error.message}`);
  return Boolean(data);
}

export async function consumeCredits(
  supabase: DbClient,
  userId: string,
  amount: number
): Promise<number> {
  if (amount <= 0) return 0;
  const { data, error } = await supabase.rpc("consume_credits", {
    p_user_id: userId,
    p_amount: amount,
  });
  if (error) throw new Error(`Consommation de crédits impossible : ${error.message}`);
  return Number(data ?? 0);
}

export async function refundCredits(
  supabase: DbClient,
  userId: string,
  amount: number
): Promise<number> {
  if (amount <= 0) return 0;
  const { data, error } = await supabase.rpc("refund_credits", {
    p_user_id: userId,
    p_amount: amount,
  });
  if (error) throw new Error(`Remboursement de crédits impossible : ${error.message}`);
  return Number(data ?? 0);
}

export async function recordReservation(
  supabase: DbClient,
  userId: string,
  jobId: string,
  amount: number
): Promise<void> {
  if (amount <= 0) return;
  await supabase.from("credit_ledger").insert({
    user_id: userId,
    job_id: jobId,
    amount,
    status: "reserved",
  });
}

export async function settleLedger(
  supabase: DbClient,
  jobId: string,
  status: "consumed" | "refunded",
  amount?: number
): Promise<void> {
  const patch: Record<string, unknown> = { status };
  if (typeof amount === "number") patch.amount = amount;
  await supabase.from("credit_ledger").update(patch).eq("job_id", jobId);
}
