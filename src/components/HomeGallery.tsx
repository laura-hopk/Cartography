import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MAP_THEMES, THEME_LIST } from '../data/themes';
import { renderMapDocument } from '../engine/renderer';
import { filterProjects, formatRelativeTime } from '../engine/projectLibrary';
import { parseProjectJson } from '../engine/exportMath';
import { MapDocument } from '../types/map';
import { BrandMark } from './BrandMark';

interface MapPreviewCanvasProps {
  doc: MapDocument;
}

const MapPreviewCanvas: React.FC<MapPreviewCanvasProps> = memo(({ doc }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const previewW = 560;
    const previewH = Math.round((doc.height / doc.width) * previewW);
    canvas.width = previewW;
    canvas.height = previewH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = previewW / doc.width;
    ctx.save();
    ctx.scale(scale, scale);
    renderMapDocument(ctx, doc, { exportScale: 1 });
    ctx.restore();
  }, [doc]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-full object-cover block"
    />
  );
});

MapPreviewCanvas.displayName = 'MapPreviewCanvas';

interface HomeGalleryProps {
  projects: MapDocument[];
  onOpenProject: (projectId: string) => void;
  onOpenNewModal: () => void;
  onImportProject: (doc: MapDocument) => void;
  onRenameProject: (projectId: string, nextTitle: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onExportProjectJson: (doc: MapDocument) => void;
  onNotice: (message: string) => void;
}

export const HomeGallery: React.FC<HomeGalleryProps> = ({
  projects,
  onOpenProject,
  onOpenNewModal,
  onImportProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onExportProjectJson,
  onNotice,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [themeFilter, setThemeFilter] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visibleProjects = useMemo(
    () => filterProjects(projects, searchQuery, themeFilter),
    [projects, searchQuery, themeFilter]
  );

  const startRename = (doc: MapDocument) => {
    setConfirmDeleteId(null);
    setEditingId(doc.id);
    setEditingTitle(doc.title);
  };

  const commitRename = () => {
    if (editingId && editingTitle.trim()) {
      onRenameProject(editingId, editingTitle.trim());
    }
    setEditingId(null);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseProjectJson(text);
      if (!parsed) {
        onNotice('Selected file is not a valid Cartograph Studio map.');
        return;
      }
      onImportProject({
        ...parsed,
        id: `map_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`,
        updatedAt: Date.now(),
      });
    } catch {
      onNotice('Could not read the selected project file.');
    }
  };

  const hasActiveFilters = searchQuery.trim().length > 0 || themeFilter !== 'all';

  return (
    <div className="h-screen w-screen flex flex-col bg-[#141417] text-[#F4F2ED] overflow-hidden">
      {/* Top Bar — Generous tablet top clearance + Brand Emblem + New Map CTA */}
      <header className="shrink-0 bg-[#18181B] border-b border-white/10 px-4 sm:px-6 pt-[calc(env(safe-area-inset-top,0px)+20px)] [@media(pointer:coarse)]:pt-[calc(env(safe-area-inset-top,0px)+28px)] pb-3 flex items-center justify-between gap-4 select-none">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark size={28} />
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span
              className="text-xl font-semibold tracking-wide text-[#F4F2ED] whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Cartograph
            </span>
            <span className="hidden sm:inline text-xs text-[#8E8A82] whitespace-nowrap">
              Atlas Studio
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenNewModal}
          className="h-10 px-4 rounded-lg bg-[#C8923A] hover:bg-[#D6A049] active:scale-[0.98] text-[#14120F] text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8923A]"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Map</span>
        </button>
      </header>

      {/* Scrollable Projects Workspace */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Page Header & Filter Controls */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <h1
                className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F2ED]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Your Maps
              </h1>
              <p className="text-xs text-[#9C988F] mt-1">
                {projects.length === 1
                  ? '1 saved atlas project'
                  : `${projects.length} saved atlas projects`}{' '}
                · Tap any map to open the studio
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search */}
              <div className="relative flex-1 sm:flex-initial sm:w-56 min-w-[180px]">
                <Search className="w-4 h-4 text-[#8A867E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search maps..."
                  aria-label="Search saved maps"
                  className="w-full h-11 pl-9 pr-3 rounded-xl bg-[#1D1D22] border border-white/10 text-xs text-[#F4F2ED] placeholder:text-[#7E7A72] focus:outline-none focus:border-[#C8923A]"
                />
              </div>

              {/* Theme Filter */}
              <select
                value={themeFilter}
                onChange={(e) => setThemeFilter(e.target.value)}
                aria-label="Filter projects by colour theme"
                className="h-11 px-3 rounded-xl bg-[#1D1D22] border border-white/10 text-xs text-[#E5E2DC] focus:outline-none focus:border-[#C8923A]"
              >
                <option value="all">All 10 themes</option>
                {THEME_LIST.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.name}
                  </option>
                ))}
              </select>

              {/* Import Saved Map File */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-11 px-3.5 rounded-xl bg-[#1D1D22] hover:bg-white/8 border border-white/10 text-xs font-medium text-[#D4D0C8] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8923A]"
              >
                <Upload className="w-4 h-4 text-[#C8923A] shrink-0" />
                <span>Import</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".cartograph,.json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {/* Empty State or Project Cards Grid */}
          {projects.length === 0 ? (
            <div className="py-20 text-center max-w-md mx-auto">
              <h2
                className="text-2xl font-semibold text-[#F4F2ED]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Your Atlas Desk is Empty
              </h2>
              <p className="text-sm text-[#9C988F] mt-2 leading-relaxed">
                Start a fresh continent from blank parchment, pick a starter world,
                or import a saved map file.
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenNewModal}
                  className="h-11 px-5 rounded-xl bg-[#C8923A] hover:bg-[#D6A049] text-[#14120F] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-11 px-4 rounded-xl bg-[#202026] hover:bg-white/8 border border-white/10 text-sm font-medium text-[#D4D0C8] inline-flex items-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import Map</span>
                </button>
              </div>
            </div>
          ) : visibleProjects.length === 0 ? (
            <div className="py-16 text-center max-w-sm mx-auto">
              <p className="text-sm font-medium text-[#E5E2DC]">
                No maps match your current search or theme filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setThemeFilter('all');
                  }}
                  className="mt-4 h-10 px-4 rounded-lg bg-[#222228] hover:bg-white/10 border border-white/10 text-xs font-medium text-[#F4F2ED]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div
              className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              data-project-grid="true"
            >
              {visibleProjects.map((project) => {
                const theme =
                  MAP_THEMES[project.style.themeId] ?? MAP_THEMES.parchment;
                const isEditing = editingId === project.id;
                const isConfirmingDelete = confirmDeleteId === project.id;

                return (
                  <article
                    key={project.id}
                    data-project-card={project.id}
                    className="group rounded-2xl bg-[#1A1A1F] border border-white/10 hover:border-[#C8923A]/50 transition-colors overflow-hidden flex flex-col"
                  >
                    {/* Live Rendered Map Thumbnail */}
                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id)}
                      aria-label={`Open ${project.title} in studio`}
                      className="relative aspect-[10/7] w-full overflow-hidden bg-[#101014] text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C8923A]"
                    >
                      <MapPreviewCanvas doc={project} />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-end justify-end p-3">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#141417]/90 text-[#F4F2ED] border border-white/15">
                          Open Studio
                        </span>
                      </div>
                    </button>

                    {/* Clean Card Metadata & Tactile Actions */}
                    <div className="p-4 flex flex-col gap-3">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename();
                          }}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            aria-label="Rename map title"
                            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-[#24242A] border border-[#C8923A] text-sm text-[#F4F2ED] focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Save map name"
                            className="h-9 w-9 rounded-lg bg-[#C8923A] text-[#14120F] flex items-center justify-center shrink-0"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel rename"
                            className="h-9 w-9 rounded-lg bg-[#24242A] text-[#A8A49B] hover:text-white flex items-center justify-center shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </form>
                      ) : (
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenProject(project.id)}
                            className="block w-full text-left text-lg font-semibold text-[#F4F2ED] hover:text-[#E5B869] transition-colors truncate"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {project.title}
                          </button>
                          <p className="text-xs text-[#9C988F] mt-0.5 truncate">
                            {theme.name} · {project.layers.length} layers ·{' '}
                            {formatRelativeTime(project.updatedAt)}
                          </p>
                        </div>
                      )}

                      {/* Action Row */}
                      <div className="flex items-center justify-between pt-2 border-t border-white/8">
                        <div className="flex items-center gap-1">
                          <span
                            className="w-3 h-3 rounded-full border border-white/20"
                            style={{ backgroundColor: theme.oceanBase }}
                            aria-hidden="true"
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-white/20"
                            style={{ backgroundColor: theme.landBase }}
                            aria-hidden="true"
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-white/20"
                            style={{ backgroundColor: theme.accentSeal }}
                            aria-hidden="true"
                          />
                        </div>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProject(project.id);
                                setConfirmDeleteId(null);
                              }}
                              className="h-9 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-9 px-2.5 rounded-lg bg-white/8 hover:bg-white/12 text-[#D4D0C8] text-xs transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startRename(project)}
                              aria-label={`Rename ${project.title}`}
                              title="Rename map"
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A49B] hover:text-white hover:bg-white/8 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateProject(project.id)}
                              aria-label={`Duplicate ${project.title}`}
                              title="Duplicate map"
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A49B] hover:text-white hover:bg-white/8 transition-colors"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onExportProjectJson(project)}
                              aria-label={`Download map backup for ${project.title}`}
                              title="Download map backup"
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A49B] hover:text-white hover:bg-white/8 transition-colors"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(project.id);
                              }}
                              aria-label={`Delete ${project.title}`}
                              title="Delete map"
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A49B] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
