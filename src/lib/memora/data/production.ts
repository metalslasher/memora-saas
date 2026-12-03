import { productionAvailability } from "../ai/production-service";
import { dailyProductionQuota, noProductionState, type ProductionState } from "../production";
import type { Db } from "./db";

/**
 * Today's writing/speaking state: the daily quota, what the learner used in
 * the last 24 hours (the same rolling window as the database rate limits) and
 * which kinds can run — none when AI is off or the monthly budget is spent, no
 * speaking when "Говоріння" is switched off. Speaking attempts are counted by
 * transcriptions. `productionLeft()` turns it into an allowance.
 */
export async function getProductionState(
  db: Db,
  profile: { id: string; dailyMinutes: number; speakingEnabled: boolean },
): Promise<ProductionState> {
  const available = await productionAvailability();
  if (!available.sentence) return noProductionState;
  const since = new Date(Date.now() - 24 * 3_600_000).toISOString();
  const used = async (feature: "sentence" | "transcribe") => {
    const { count, error } = await db
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .eq("feature", feature)
      .gt("created_at", since);
    if (error) throw error;
    return count ?? 0;
  };
  const speaking = available.speaking && profile.speakingEnabled;
  const [sentenceUsed, speakingUsed] = await Promise.all([used("sentence"), speaking ? used("transcribe") : 0]);
  return {
    quota: dailyProductionQuota(profile.dailyMinutes),
    used: { sentence: sentenceUsed, speaking: speakingUsed },
    enabled: { sentence: true, speaking },
  };
}
