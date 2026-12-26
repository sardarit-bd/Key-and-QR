import test from "node:test";
import assert from "node:assert/strict";
import { evaluateStandaloneAdminAccess } from "./adminGuard.utils.js";

test("blocks rendering before hydration completes", () => {
  const res = evaluateStandaloneAdminAccess({
    hydrated: false,
    isInitialized: true,
    user: { _id: "a1", role: "admin" },
    pathname: "/admin/quotes/preview",
  });
  assert.deepEqual(res, { allowRender: false, redirectTo: null });
});

test("blocks rendering while initializeAuth() is still running (e.g., refresh token in flight)", () => {
  const res = evaluateStandaloneAdminAccess({
    hydrated: true,
    isInitialized: false,
    user: null,
    pathname: "/admin/quotes/preview",
  });
  assert.deepEqual(res, { allowRender: false, redirectTo: null });
});

test("redirects unauthenticated user (e.g., after invalid refresh token fails) to /login with redirect param", () => {
  const res = evaluateStandaloneAdminAccess({
    hydrated: true,
    isInitialized: true,
    user: null,
    pathname: "/admin/quotes/preview",
  });
  assert.deepEqual(res, {
    allowRender: false,
    redirectTo: "/login?redirect=%2Fadmin%2Fquotes%2Fpreview",
  });
});

test("redirects authenticated non-admin user to /dashboard/user", () => {
  const res = evaluateStandaloneAdminAccess({
    hydrated: true,
    isInitialized: true,
    user: { _id: "u1", role: "user" },
    pathname: "/admin/quotes/preview",
  });
  assert.deepEqual(res, {
    allowRender: false,
    redirectTo: "/dashboard/user",
  });
});

test("allows authenticated admin after hydration and auth initialization complete", () => {
  const res = evaluateStandaloneAdminAccess({
    hydrated: true,
    isInitialized: true,
    user: { _id: "a1", role: "admin" },
    pathname: "/admin/quotes/preview",
  });
  assert.deepEqual(res, {
    allowRender: true,
    redirectTo: null,
  });
});
