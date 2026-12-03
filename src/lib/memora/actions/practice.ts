"use server";

import { requireActionContext } from "../data/context";
import { syncGoalDay } from "../data/goal";
import {
  getPracticeSession,
  gradeCard,
  setCardStatus,
  undoReview,
} from "../data/practice";
import { getProfile } from "../data/profile";
import type {
  CardStatus,
  GoalSync,
  PracticeLoad,
  Profile,
  ReviewOutcome,
  ReviewRating,
  StoredSchedule,
} from "../types";
import { validateCardStatus, validateId, validateReviewInput } from "../validation";
import { fail, ok, type ActionResult } from "./result";

/** Re-checks today's goal; a failure here must never lose the review itself. */
async function syncGoalSafely(
  db: Parameters<typeof syncGoalDay>[0],
  profile: Profile,
  wasMet: boolean,
): Promise<GoalSync | null> {
  try {
    return await syncGoalDay(db, profile, wasMet);
  } catch {
    return null;
  }
}

async function requireProfile(db: Parameters<typeof getProfile>[0], userId: string) {
  const profile = await getProfile(db, userId);
  if (!profile) throw new Error("Профіль не знайдено. Онови сторінку.");
  return profile;
}

/** Grades one card; the client has already moved on optimistically. */
export async function gradeCardAction(input: {
  cardId: string;
  rating: ReviewRating;
  responseText: string;
  elapsedMs: number;
  countedMs: number;
  /** One key per rating on the client: a retried request is not counted twice. */
  clientKey: string;
  /** The client already shows today's goal as met: nothing to re-check. */
  goalMet: boolean;
}): Promise<ActionResult<ReviewOutcome & { goal: GoalSync | null }>> {
  try {
    const review = validateReviewInput(input);
    const { supabase, user } = await requireActionContext();
    const profile = await requireProfile(supabase, user.id);
    const outcome = await gradeCard(supabase, profile, review);
    const goal = input.goalMet === true ? null : await syncGoalSafely(supabase, profile, false);
    return ok({ ...outcome, goal });
  } catch (error) {
    return fail(error);
  }
}

export async function undoReviewAction(
  logId: string,
  goalMet: boolean,
): Promise<ActionResult<{ cardId: string; schedule: StoredSchedule; goal: GoalSync | null }>> {
  try {
    const cleanId = validateId(logId, "Оцінку");
    const { supabase, user } = await requireActionContext();
    const [undone, profile] = await Promise.all([undoReview(supabase, cleanId), requireProfile(supabase, user.id)]);
    return ok({ ...undone, goal: await syncGoalSafely(supabase, profile, goalMet === true) });
  } catch (error) {
    return fail(error);
  }
}

export async function setCardStatusAction(
  cardId: string,
  status: CardStatus,
): Promise<ActionResult> {
  try {
    const cleanId = validateId(cardId, "Картку");
    const cleanStatus = validateCardStatus(status);
    const { supabase } = await requireActionContext();
    await setCardStatus(supabase, cleanId, cleanStatus);
    return ok();
  } catch (error) {
    return fail(error);
  }
}

/**
 * Reloads the session cards, allowing `extraNew` new words beyond today's pace
 * and `extraProduction` writing/speaking exercises per kind beyond the quota.
 */
export async function loadPracticeAction(
  extraNew: number,
  extraProduction = 0,
): Promise<ActionResult<PracticeLoad>> {
  try {
    const clamp = (value: number) => (Number.isInteger(value) ? Math.min(Math.max(value, 0), 100) : 0);
    const { supabase, user } = await requireActionContext();
    const profile = await requireProfile(supabase, user.id);
    return ok(
      await getPracticeSession(supabase, profile, {
        extraNew: clamp(extraNew),
        extraProduction: clamp(extraProduction),
      }),
    );
  } catch (error) {
    return fail(error);
  }
}
