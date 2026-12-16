import { MapDocument } from '../types/map';
import {
  createArchipelagoTemplate,
  createFrostmarchTemplate,
  createStarterMapDocument,
} from '../data/themes';
import { parseProjectJson } from './exportMath';

export const LIBRARY_STORAGE_KEY = 'cartograph_studio_library_v1';
export const LEGACY_SINGLE_DOC_KEY = 'cartograph_studio_active_doc_v1';

export function createSeedLibrary(): MapDocument[] {
  const now = Date.now();
  const valdris = { ...createStarterMapDocument(), id: 'map_valdris_seed', updatedAt: now };
  const atolls = {
    ...createArchipelagoTemplate(),
    id: 'map_atolls_seed',
    updatedAt: now - 1000 * 60 * 45,
  };
  const frostmarch = {
    ...createFrostmarchTemplate(),
    id: 'map_frostmarch_seed',
    updatedAt: now - 1000 * 60 * 180,
  };
  return [valdris, atolls, frostmarch];
}

export function sortProjectsByUpdated(projects: MapDocument[]): MapDocument[] {
  return [...projects].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function upsertProjectInLibrary(
  projects: MapDocument[],
  doc: MapDocument
): MapDocument[] {
  const stamped: MapDocument = {
    ...doc,
    updatedAt: doc.updatedAt || Date.now(),
  };
  const exists = projects.some((p) => p.id === stamped.id);
  const next = exists
    ? projects.map((p) => (p.id === stamped.id ? stamped : p))
    : [stamped, ...projects];
  return sortProjectsByUpdated(next);
}

export function duplicateProjectInLibrary(
  projects: MapDocument[],
  projectId: string
): { projects: MapDocument[]; copy: MapDocument | null } {
  const source = projects.find((p) => p.id === projectId);
  if (!source) return { projects, copy: null };

  const copy: MapDocument = {
    ...(JSON.parse(JSON.stringify(source)) as MapDocument),
    id: `map_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`,
    title: `${source.title} Copy`,
    updatedAt: Date.now(),
  };

  return {
    projects: sortProjectsByUpdated([copy, ...projects]),
    copy,
  };
}

export function renameProjectInLibrary(
  projects: MapDocument[],
  projectId: string,
  nextTitle: string
): MapDocument[] {
  const trimmed = nextTitle.trim();
  if (!trimmed) return projects;
  return sortProjectsByUpdated(
    projects.map((p) =>
      p.id === projectId ? { ...p, title: trimmed, updatedAt: Date.now() } : p
    )
  );
}

export function deleteProjectFromLibrary(
  projects: MapDocument[],
  projectId: string
): MapDocument[] {
  return projects.filter((p) => p.id !== projectId);
}

export function filterProjects(
  projects: MapDocument[],
  query: string,
  themeFilter: string
): MapDocument[] {
  const q = query.trim().toLowerCase();
  return sortProjectsByUpdated(
    projects.filter((p) => {
      if (themeFilter !== 'all' && p.style.themeId !== themeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.style.cartoucheSubtitle.toLowerCase().includes(q)
      );
    })
  );
}

export function loadProjectLibraryFromStorage(storage?: Pick<Storage, 'getItem'>): MapDocument[] {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return createSeedLibrary();

  try {
    const raw = store.getItem(LIBRARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            Array.isArray(item.layers)
        ) as MapDocument[];
        if (valid.length > 0) {
          return sortProjectsByUpdated(valid);
        }
        // User intentionally emptied all maps
        return [];
      }
    }

    // Migrate legacy single-map storage seamlessly if present
    const legacy = store.getItem(LEGACY_SINGLE_DOC_KEY);
    if (legacy) {
      const migrated = parseProjectJson(legacy);
      if (migrated) {
        const seeds = createSeedLibrary().filter((s) => s.title !== migrated.title);
        return sortProjectsByUpdated([migrated, ...seeds]);
      }
    }
  } catch {
    // ignore corrupted storage
  }

  return createSeedLibrary();
}

export function saveProjectLibraryToStorage(
  projects: MapDocument[],
  storage?: Pick<Storage, 'setItem'>
): void {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!store) return;
  try {
    store.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // ignore quota errors
  }
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}
