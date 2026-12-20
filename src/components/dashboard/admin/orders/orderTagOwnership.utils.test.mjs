import test from "node:test";
import assert from "node:assert/strict";
import { isHistoricalOrderTagAssignment } from "./orderTagOwnership.utils.js";

test("identifies a reset tag (assignedOrderId: null) as historical", () => {
  const tagObj = { _id: "tag1", tagCode: "TAG-001", assignedOrderId: null, isActivated: false };
  assert.equal(isHistoricalOrderTagAssignment(tagObj, "order-1"), true);
});

test("identifies a reassigned tag (assignedOrderId belongs to a different order) as historical", () => {
  const tagObj = { _id: "tag1", tagCode: "TAG-001", assignedOrderId: "order-2", isActivated: true };
  assert.equal(isHistoricalOrderTagAssignment(tagObj, "order-1"), true);
});

test("does not mark a currently assigned tag (matching assignedOrderId) as historical", () => {
  const tagObj = { _id: "tag1", tagCode: "TAG-001", assignedOrderId: "order-1", isActivated: true };
  assert.equal(isHistoricalOrderTagAssignment(tagObj, "order-1"), false);
});

test("handles unpopulated, missing, or null tag references safely without false positives", () => {
  assert.equal(isHistoricalOrderTagAssignment("tag1", "order-1"), false);
  assert.equal(isHistoricalOrderTagAssignment(null, "order-1"), false);
  assert.equal(isHistoricalOrderTagAssignment({ _id: "tag1", tagCode: "TAG-001" }, "order-1"), false);
  assert.equal(isHistoricalOrderTagAssignment({ _id: "tag1", assignedOrderId: null }, null), false);
});
