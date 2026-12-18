import test from "node:test";
import assert from "node:assert/strict";
import {
  PLAN_CREDITS,
  APPOINTMENT_CREDIT_COST,
  resolvePlanAllocation,
} from "../lib/credit-plans.js";

test("credit constants match documented CareConnect billing rules", () => {
  assert.equal(APPOINTMENT_CREDIT_COST, 2);
  assert.equal(PLAN_CREDITS.free_user, 0);
  assert.equal(PLAN_CREDITS.standard, 10);
  assert.equal(PLAN_CREDITS.premium, 24);
});

test("resolvePlanAllocation prioritizes highest active subscription tier", () => {
  assert.deepEqual(
    resolvePlanAllocation({ hasBasic: true, hasStandard: true, hasPremium: true }),
    { currentPlan: "premium", creditsToAllocate: 24 }
  );
  assert.deepEqual(
    resolvePlanAllocation({ hasBasic: true, hasStandard: true }),
    { currentPlan: "standard", creditsToAllocate: 10 }
  );
  assert.deepEqual(resolvePlanAllocation({ hasBasic: true }), {
    currentPlan: "free_user",
    creditsToAllocate: 0,
  });
});

test("resolvePlanAllocation returns null when user has no active plan", () => {
  assert.equal(resolvePlanAllocation({}), null);
  assert.equal(resolvePlanAllocation(), null);
});
