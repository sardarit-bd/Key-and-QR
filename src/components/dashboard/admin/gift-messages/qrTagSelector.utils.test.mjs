import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  buildPageNumbers,
  getShowingRange,
  normalizeTagSearch,
  parseAvailableTagsResponse,
} from './qrTagSelector.utils.js';

test('parseAvailableTagsResponse extracts items and meta from canonical backend shape { data: { data, meta } }', () => {
  const apiResponse = {
    success: true,
    message: 'Tags fetched successfully',
    data: {
      meta: { page: 2, limit: 20, total: 55, totalPage: 3 },
      data: [
        { _id: 't1', tagCode: 'INSPIRE-ABCDE-12345' },
        { _id: 't2', tagCode: 'INSPIRE-FGHIJ-67890' },
      ],
    },
  };

  const parsed = parseAvailableTagsResponse(apiResponse, 1, DEFAULT_PAGE_SIZE);
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].tagCode, 'INSPIRE-ABCDE-12345');
  assert.deepEqual(parsed.meta, { page: 2, limit: 20, total: 55, totalPage: 3 });
});

test('parseAvailableTagsResponse handles empty results safely', () => {
  const apiResponse = {
    success: true,
    data: {
      meta: { page: 1, limit: 20, total: 0, totalPage: 0 },
      data: [],
    },
  };

  const parsed = parseAvailableTagsResponse(apiResponse, 1, 20);
  assert.deepEqual(parsed.items, []);
  assert.equal(parsed.meta.total, 0);
  assert.equal(parsed.meta.totalPage, 1);
});

test('normalizeTagSearch trims leading and trailing whitespace', () => {
  assert.equal(normalizeTagSearch('  inspire-0001  '), 'inspire-0001');
  assert.equal(normalizeTagSearch('   '), '');
  assert.equal(normalizeTagSearch(null), '');
});

test('getShowingRange computes X–Y of Z accurately across pages and empty state', () => {
  assert.deepEqual(getShowingRange(1, 20, 55, 20), { start: 1, end: 20, total: 55 });
  assert.deepEqual(getShowingRange(3, 20, 55, 15), { start: 41, end: 55, total: 55 });
  assert.deepEqual(getShowingRange(1, 50, 12, 12), { start: 1, end: 12, total: 12 });
  assert.deepEqual(getShowingRange(1, 20, 0, 0), { start: 0, end: 0, total: 0 });
});

test('PAGE_SIZE_OPTIONS includes 20, 50, 100 with default 20', () => {
  assert.deepEqual(PAGE_SIZE_OPTIONS, [20, 50, 100]);
  assert.equal(DEFAULT_PAGE_SIZE, 20);
});

test('buildPageNumbers renders direct pages and ellipsis for large inventories', () => {
  assert.deepEqual(buildPageNumbers(1, 3), [1, 2, 3]);
  assert.deepEqual(buildPageNumbers(1, 10), [1, 2, '...', 10]);
  assert.deepEqual(buildPageNumbers(5, 10), [1, '...', 4, 5, 6, '...', 10]);
  assert.deepEqual(buildPageNumbers(10, 10), [1, '...', 9, 10]);
});
