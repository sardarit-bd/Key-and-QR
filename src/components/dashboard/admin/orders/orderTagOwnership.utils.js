/**
 * Determines whether a tag referenced in an Order's historical assignment list
 * is no longer currently owned by that order (i.e., it was reset to unused or
 * reassigned to a different order).
 *
 * Returns false safely when tagObj is unpopulated (string/null) or orderId is missing,
 * so missing population data does not falsely flag a tag as historical.
 *
 * @param {object | string | null | undefined} tagObj
 * @param {string | object | null | undefined} orderId
 * @returns {boolean}
 */
export function isHistoricalOrderTagAssignment(tagObj, orderId) {
  if (!tagObj || typeof tagObj !== "object" || !orderId) {
    return false;
  }

  // Only evaluate when assignedOrderId is explicitly present on the populated Tag object
  if (!Object.prototype.hasOwnProperty.call(tagObj, "assignedOrderId")) {
    return false;
  }

  const currentAssignedOrderId =
    tagObj.assignedOrderId && typeof tagObj.assignedOrderId === "object"
      ? tagObj.assignedOrderId._id || tagObj.assignedOrderId.toString?.()
      : tagObj.assignedOrderId;

  if (!currentAssignedOrderId) {
    return true;
  }

  return String(currentAssignedOrderId) !== String(orderId);
}
