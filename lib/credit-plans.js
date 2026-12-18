// Credit allocations per monthly subscription tier
export const PLAN_CREDITS = {
  free_user: 0, // Basic plan: 2 starter credits on signup
  standard: 10, // Standard plan: 10 credits per month
  premium: 24, // Premium plan: 24 credits per month
};

// Each consultation costs 2 credits
export const APPOINTMENT_CREDIT_COST = 2;

/**
 * Resolve the active subscription tier and monthly credit allocation.
 * @param {{ hasBasic?: boolean, hasStandard?: boolean, hasPremium?: boolean }} flags
 * @returns {{ currentPlan: string, creditsToAllocate: number } | null}
 */
export function resolvePlanAllocation({
  hasBasic = false,
  hasStandard = false,
  hasPremium = false,
} = {}) {
  if (hasPremium) {
    return { currentPlan: "premium", creditsToAllocate: PLAN_CREDITS.premium };
  }
  if (hasStandard) {
    return { currentPlan: "standard", creditsToAllocate: PLAN_CREDITS.standard };
  }
  if (hasBasic) {
    return { currentPlan: "free_user", creditsToAllocate: PLAN_CREDITS.free_user };
  }
  return null;
}
