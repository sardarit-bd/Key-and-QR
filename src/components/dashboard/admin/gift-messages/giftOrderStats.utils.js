/**
 * Single-source-of-truth statistics and eligibility calculations for
 * Gift Messages Order Details (used by AdminGiftOrderDetailsPage).
 */
export function computeGiftOrderStats(gifts = []) {
  const list = Array.isArray(gifts) ? gifts : [];
  const total = list.length;
  const approved = list.filter((g) => g?.status === 'approved').length;
  const pendingGifts = list.filter((g) => g?.status === 'pending');
  const pending = pendingGifts.length;
  const rejected = list.filter((g) => g?.status === 'rejected').length;

  const isGiftAssigned = (g) =>
    g?.assignmentStatus === 'assigned' || Boolean(g?.assignedTag);

  const assigned = list.filter(isGiftAssigned).length;
  const unassigned = total - assigned;

  const unassignedApprovedGifts = list.filter(
    (g) => g?.status === 'approved' && !isGiftAssigned(g)
  );

  const pendingGiftIds = pendingGifts.map((g) => g._id).filter(Boolean);
  const assignedTagCodes = list
    .map((g) => g?.assignedTag?.tagCode)
    .filter(Boolean);

  return {
    total,
    approved,
    pending,
    rejected,
    assigned,
    unassigned,
    pendingGiftIds,
    unassignedApprovedGifts,
    assignedTagCodes,
  };
}

/**
 * Guard ensuring BulkAssignTagsModal never mounts unless explicitly opened
 * AND at least one approved, unassigned gift is eligible.
 */
export function shouldMountBulkAssignModal(showBulkAssignModal, unassignedApprovedGifts = []) {
  return Boolean(
    showBulkAssignModal === true &&
      Array.isArray(unassignedApprovedGifts) &&
      unassignedApprovedGifts.length > 0
  );
}
