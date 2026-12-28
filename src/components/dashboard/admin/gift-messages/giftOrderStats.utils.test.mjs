import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGiftOrderStats,
  shouldMountBulkAssignModal,
} from './giftOrderStats.utils.js';

test('BulkAssignTagsModal does not mount when showBulkAssignModal is false (initial page load)', () => {
  const gifts = [{ _id: 'g1', status: 'approved', assignmentStatus: 'unassigned' }];
  const stats = computeGiftOrderStats(gifts);
  assert.equal(shouldMountBulkAssignModal(false, stats.unassignedApprovedGifts), false);
});

test('BulkAssignTagsModal does not mount when zero eligible approved+unassigned gifts exist', () => {
  const gifts = [
    { _id: 'g1', status: 'approved', assignmentStatus: 'assigned', assignedTag: { tagCode: 'TAG-1' } },
    { _id: 'g2', status: 'pending', assignmentStatus: 'unassigned' },
  ];
  const stats = computeGiftOrderStats(gifts);
  assert.equal(stats.unassignedApprovedGifts.length, 0);
  assert.equal(shouldMountBulkAssignModal(true, stats.unassignedApprovedGifts), false);
});

test('BulkAssignTagsModal mounts with full gift objects when explicitly opened and eligible gifts exist', () => {
  const gift1 = { _id: 'g1', text: 'Happy Birthday', status: 'approved', assignmentStatus: 'unassigned' };
  const gift2 = { _id: 'g2', text: 'Already tagged', status: 'approved', assignmentStatus: 'assigned', assignedTag: { tagCode: 'TAG-2' } };
  const stats = computeGiftOrderStats([gift1, gift2]);

  assert.equal(stats.total, 2);
  assert.equal(stats.approved, 2);
  assert.equal(stats.assigned, 1);
  assert.equal(stats.unassigned, 1);
  assert.equal(stats.unassignedApprovedGifts.length, 1);
  assert.deepEqual(stats.unassignedApprovedGifts[0], gift1);
  assert.equal(shouldMountBulkAssignModal(true, stats.unassignedApprovedGifts), true);
});

test('computeGiftOrderStats computes pending, approved, rejected, assigned, and tag codes consistently', () => {
  const gifts = [
    { _id: 'p1', status: 'pending', assignmentStatus: 'unassigned' },
    { _id: 'p2', status: 'pending', assignmentStatus: 'unassigned' },
    { _id: 'a1', status: 'approved', assignmentStatus: 'assigned', assignedTag: { tagCode: 'TAG-A1' } },
    { _id: 'a2', status: 'approved', assignmentStatus: 'unassigned' },
    { _id: 'r1', status: 'rejected', assignmentStatus: 'unassigned' },
  ];
  const stats = computeGiftOrderStats(gifts);

  assert.equal(stats.total, 5);
  assert.equal(stats.pending, 2);
  assert.deepEqual(stats.pendingGiftIds, ['p1', 'p2']);
  assert.equal(stats.approved, 2);
  assert.equal(stats.rejected, 1);
  assert.equal(stats.assigned, 1);
  assert.equal(stats.unassigned, 4);
  assert.equal(stats.unassignedApprovedGifts.length, 1);
  assert.equal(stats.unassignedApprovedGifts[0]._id, 'a2');
  assert.deepEqual(stats.assignedTagCodes, ['TAG-A1']);
});
