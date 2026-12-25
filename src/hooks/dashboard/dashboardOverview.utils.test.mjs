import test from "node:test";
import assert from "node:assert/strict";
import {
  DASHBOARD_KEYS,
  getDashboardOverviewQueryKey,
  shouldFetchDashboardOverview,
  invalidateDashboardOverview,
} from "./dashboardOverview.utils.js";

test("DASHBOARD_KEYS.overview keeps stable prefix and scopes per user ID", () => {
  assert.deepEqual(DASHBOARD_KEYS.overview, ["dashboard", "overview"]);

  const keyA = getDashboardOverviewQueryKey({ _id: "user-a-123" });
  const keyB = getDashboardOverviewQueryKey({ _id: "user-b-456" });
  const keyAnon = getDashboardOverviewQueryKey(null);

  assert.deepEqual(keyA, ["dashboard", "overview", "user-a-123"]);
  assert.deepEqual(keyB, ["dashboard", "overview", "user-b-456"]);
  assert.deepEqual(keyAnon, ["dashboard", "overview", "anonymous"]);
  assert.notDeepEqual(keyA, keyB);
});

test("query enabled guard blocks uninitialized and unauthenticated sessions", () => {
  assert.equal(shouldFetchDashboardOverview({ isInitialized: false, user: null }), false);
  assert.equal(
    shouldFetchDashboardOverview({ isInitialized: false, user: { _id: "user-a" } }),
    false
  );
  assert.equal(shouldFetchDashboardOverview({ isInitialized: true, user: null }), false);
  assert.equal(shouldFetchDashboardOverview({ isInitialized: true, user: {} }), false);

  // Valid manual or Google authenticated user
  assert.equal(
    shouldFetchDashboardOverview({
      isInitialized: true,
      user: { _id: "user-local-1", provider: "local" },
    }),
    true
  );
  assert.equal(
    shouldFetchDashboardOverview({
      isInitialized: true,
      user: { _id: "user-google-1", provider: "google" },
    }),
    true
  );
});

test("invalidateDashboardOverview invalidates using the shared prefix", () => {
  const calls = [];
  const mockQueryClient = {
    invalidateQueries(arg) {
      calls.push(arg);
    },
  };

  invalidateDashboardOverview(mockQueryClient);
  assert.deepEqual(calls, [{ queryKey: ["dashboard", "overview"] }]);
});

test("account switching isolates User A cache from newly registered User B (Digital Trial)", () => {
  const cache = new Map();

  // 1. User A (existing physical tag owner) loads dashboard
  const userA = { _id: "user-a" };
  const keyA = JSON.stringify(getDashboardOverviewQueryKey(userA));
  cache.set(keyA, {
    dailyUsage: { isDigitalOnly: false, digitalTrialUsed: 0, isTrialExhausted: false },
  });

  // 2. User A logs out -> query disabled
  assert.equal(shouldFetchDashboardOverview({ isInitialized: true, user: null }), false);

  // 3. User B registers via email/password and verifies email -> query enabled with distinct key
  const userB = { _id: "user-b", provider: "local", isEmailVerified: true };
  assert.equal(shouldFetchDashboardOverview({ isInitialized: true, user: userB }), true);

  const keyB = JSON.stringify(getDashboardOverviewQueryKey(userB));
  assert.notEqual(keyB, keyA);
  // User B does NOT hit User A's stale cache entry
  assert.equal(cache.get(keyB), undefined);
});
