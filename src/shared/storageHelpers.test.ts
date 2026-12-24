import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ClosedTabStack,
  MAX_CLOSED_TABS,
  filterHistoryEntries,
  formatBytes,
  isUrlBookmarked,
  recordHistoryEntry,
} from './storageHelpers';

test('ClosedTabStack pushes, pops LIFO, ignores about:blank, and caps size', () => {
  const stack = new ClosedTabStack();
  assert.equal(stack.canReopen, false);
  stack.push('about:blank');
  assert.equal(stack.size, 0);

  for (let i = 0; i < MAX_CLOSED_TABS + 5; i++) {
    stack.push(`https://example.com/${i}`);
  }
  assert.equal(stack.size, MAX_CLOSED_TABS);
  assert.equal(stack.pop(), `https://example.com/${MAX_CLOSED_TABS + 4}`);
});

test('recordHistoryEntry deduplicates URLs, increments visitCount, and moves to top', () => {
  let entries = recordHistoryEntry([], 'https://a.example', 'A', 100, '1');
  entries = recordHistoryEntry(entries, 'https://b.example', 'B', 200, '2');
  entries = recordHistoryEntry(entries, 'https://a.example', 'A Updated', 300, '3');

  assert.equal(entries.length, 2);
  assert.equal(entries[0].url, 'https://a.example');
  assert.equal(entries[0].title, 'A Updated');
  assert.equal(entries[0].visitCount, 2);
  assert.equal(entries[0].visitedAt, 300);
});

test('filterHistoryEntries matches title or url case-insensitively', () => {
  const entries = recordHistoryEntry(
    recordHistoryEntry([], 'https://www.youtube.com', 'YouTube', 100, '1'),
    'https://example.org',
    'Example Docs',
    200,
    '2'
  );
  assert.equal(filterHistoryEntries(entries, 'DOCS').length, 1);
  assert.equal(filterHistoryEntries(entries, 'youtube.com').length, 1);
  assert.equal(filterHistoryEntries(entries, 'missing').length, 0);
});

test('isUrlBookmarked and formatBytes work accurately', () => {
  assert.equal(
    isUrlBookmarked([{ id: '1', title: 'YT', url: 'https://www.youtube.com', createdAt: 0 }], 'https://www.youtube.com'),
    true
  );
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1.0 KB');
  assert.equal(formatBytes(1536 * 1024), '1.5 MB');
});
