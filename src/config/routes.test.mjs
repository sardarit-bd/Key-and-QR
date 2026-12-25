import test from "node:test";
import assert from "node:assert/strict";
import {
  isPublicRoute,
  isGuestOnlyRoute,
  isProtectedRoute,
  isAdminRoute,
  isApiRoute,
} from "./routes.js";

test("dashboard routes are classified as protected and not public", () => {
  for (const path of [
    "/dashboard",
    "/dashboard/user",
    "/dashboard/user/favorites",
    "/dashboard/admin",
    "/dashboard/admin/users",
  ]) {
    assert.equal(isProtectedRoute(path), true, `Expected ${path} to be protected`);
    assert.equal(isPublicRoute(path), false, `Expected ${path} not to be public`);
  }
});

test("standalone /admin/* routes are protected and marked as admin-only", () => {
  for (const path of [
    "/admin",
    "/admin/profile",
    "/admin/quotes/preview",
    "/admin/content-management/announcement",
  ]) {
    assert.equal(isProtectedRoute(path), true, `Expected ${path} to be protected`);
    assert.equal(isAdminRoute(path), true, `Expected ${path} to be admin-only`);
    assert.equal(isPublicRoute(path), false, `Expected ${path} not to be public`);
  }
});

test("guest physical tag QR scanning routes remain public and unprotected", () => {
  for (const path of ["/t/ABC123", "/t/TAG-XYZ", "/q/65f123456789", "/quotes"]) {
    assert.equal(isPublicRoute(path), true, `Expected ${path} to be public`);
    assert.equal(isProtectedRoute(path), false, `Expected ${path} not to be protected`);
    assert.equal(isAdminRoute(path), false, `Expected ${path} not to be admin`);
  }
});

test("auth and OAuth routes remain public", () => {
  for (const path of ["/login", "/signup", "/callback", "/forgot-password", "/reset-password"]) {
    assert.equal(isPublicRoute(path), true, `Expected ${path} to be public`);
    assert.equal(isProtectedRoute(path), false, `Expected ${path} not to be protected`);
  }
  assert.equal(isGuestOnlyRoute("/login"), true);
  assert.equal(isGuestOnlyRoute("/signup"), true);
  assert.equal(isGuestOnlyRoute("/callback"), false);
});

test("API routes are identified separately", () => {
  assert.equal(isApiRoute("/api/v1/scan/public/ABC123"), true);
  assert.equal(isApiRoute("/dashboard/user"), false);
});
