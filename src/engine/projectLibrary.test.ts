import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeedLibrary,
  deleteProjectFromLibrary,
  duplicateProjectInLibrary,
  filterProjects,
  formatRelativeTime,
  loadProjectLibraryFromStorage,
  renameProjectInLibrary,
  saveProjectLibraryToStorage,
  upsertProjectInLibrary,
} from './projectLibrary';
import { createBlankMapDocument } from '../data/themes';

test('seed library contains 3 distinct curated fantasy maps', () => {
  const seeds = createSeedLibrary();
  assert.equal(seeds.length, 3);
  const ids = new Set(seeds.map((s) => s.id));
  assert.equal(ids.size, 3);
});

test('upsert, duplicate, rename, and delete manage library immutably', () => {
  let list = createSeedLibrary();
  const created = createBlankMapDocument('Ashen Coast', 'cinder');
  list = upsertProjectInLibrary(list, created);
  assert.equal(list.length, 4);
  assert.equal(list[0].id, created.id);

  const dup = duplicateProjectInLibrary(list, created.id);
  assert.ok(dup.copy);
  assert.equal(dup.projects.length, 5);
  assert.equal(dup.copy.title, 'Ashen Coast Copy');

  const renamed = renameProjectInLibrary(dup.projects, dup.copy.id, 'Ember Isles');
  assert.equal(renamed.find((p) => p.id === dup.copy!.id)?.title, 'Ember Isles');

  const afterDelete = deleteProjectFromLibrary(renamed, dup.copy.id);
  assert.equal(afterDelete.length, 4);
});

test('filterProjects matches by title query and theme filter', () => {
  const list = createSeedLibrary();
  const byTitle = filterProjects(list, 'frost', 'all');
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].title, 'Frostmarch Reach');

  const byTheme = filterProjects(list, '', 'nautical');
  assert.equal(byTheme.length, 1);
  assert.equal(byTheme[0].title, 'The Shattered Atolls');
});

test('save and load project library round-trip cleanly via storage adapter', () => {
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  const seeds = createSeedLibrary();
  saveProjectLibraryToStorage(seeds, mockStorage);
  const restored = loadProjectLibraryFromStorage(mockStorage);
  assert.equal(restored.length, seeds.length);
  assert.equal(restored[0].title, seeds[0].title);
});

test('formatRelativeTime formats seconds, minutes, and hours clearly', () => {
  const now = 1_700_000_000_000;
  assert.equal(formatRelativeTime(now - 20_000, now), 'Just now');
  assert.equal(formatRelativeTime(now - 5 * 60_000, now), '5m ago');
  assert.equal(formatRelativeTime(now - 3 * 3600_000, now), '3h ago');
});
