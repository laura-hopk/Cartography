import React, { useEffect, useRef, useState } from 'react';
import { Compass, FilePlus2, Map, MountainSnow, Upload, X } from 'lucide-react';
import { MapDocument, MapThemeId } from '../types/map';
import {
  createArchipelagoTemplate,
  createBlankMapDocument,
  createFrostmarchTemplate,
  createStarterMapDocument,
  THEME_LIST,
} from '../data/themes';
import { parseProjectJson } from '../engine/exportMath';

type TemplateKey = 'blank' | 'valdris' | 'atolls' | 'frostmarch';

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreateDocument: (doc: MapDocument) => void;
}

const TEMPLATE_OPTIONS: {
  id: TemplateKey;
  label: string;
  subtitle: string;
  defaultTitle: string;
  defaultTheme: MapThemeId;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'blank',
    label: 'Blank Parchment',
    subtitle: 'Open sea with 6 ready layers for drawing continents from scratch.',
    defaultTitle: 'Untitled Realm',
    defaultTheme: 'parchment',
    icon: FilePlus2,
  },
  {
    id: 'valdris',
    label: 'Isles of Valdris',
    subtitle: 'Complete fantasy continent with rivers, alpine peaks, and towns.',
    defaultTitle: 'The Sundered Isles',
    defaultTheme: 'parchment',
    icon: Map,
  },
  {
    id: 'atolls',
    label: 'Shattered Atolls',
    subtitle: 'Nautical island chain crafted for sea voyages and trade routes.',
    defaultTitle: 'The Shattered Atolls',
    defaultTheme: 'nautical',
    icon: Compass,
  },
  {
    id: 'frostmarch',
    label: 'Frostmarch Reach',
    subtitle: 'Sub-arctic fjord peninsula with boreal woods and glacial peaks.',
    defaultTitle: 'Frostmarch Reach',
    defaultTheme: 'frostmarch',
    icon: MountainSnow,
  },
];

export const ProjectModal: React.FC<ProjectModalProps> = ({
  open,
  onClose,
  onCreateDocument,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateKey>('blank');
  const [selectedTheme, setSelectedTheme] = useState<MapThemeId>('parchment');
  const [title, setTitle] = useState('Untitled Realm');
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setImportError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSelectTemplate = (tpl: (typeof TEMPLATE_OPTIONS)[number]) => {
    setSelectedTemplate(tpl.id);
    setSelectedTheme(tpl.defaultTheme);
    setTitle(tpl.defaultTitle);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || 'Untitled Realm';
    let baseDoc: MapDocument;
    if (selectedTemplate === 'valdris') {
      baseDoc = createStarterMapDocument();
    } else if (selectedTemplate === 'atolls') {
      baseDoc = createArchipelagoTemplate();
    } else if (selectedTemplate === 'frostmarch') {
      baseDoc = createFrostmarchTemplate();
    } else {
      baseDoc = createBlankMapDocument(cleanTitle, selectedTheme);
    }

    const nextDoc: MapDocument = {
      ...baseDoc,
      id: `map_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`,
      title: cleanTitle,
      updatedAt: Date.now(),
      style: {
        ...baseDoc.style,
        themeId: selectedTheme,
      },
    };
    onCreateDocument(nextDoc);
    onClose();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseProjectJson(text);
      if (!parsed) {
        setImportError('File is not a valid Cartograph Studio project.');
        return;
      }
      onCreateDocument({
        ...parsed,
        id: `map_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`,
        updatedAt: Date.now(),
      });
      onClose();
    } catch {
      setImportError('Could not read the selected file.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#1A1A1E] border border-white/12 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2
              id="project-modal-title"
              className="text-xl font-semibold text-[#F4F2ED]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Create New Map
            </h2>
            <p className="text-xs text-[#9C988F] mt-0.5">
              Choose a starting canvas, pick any of the 10 colour themes, or import a saved file.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new map dialog"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A49B] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="overflow-y-auto p-6 space-y-6">
          {/* Map Title */}
          <div>
            <label
              htmlFor="new-map-title-input"
              className="block text-xs font-semibold text-[#A8A49B] mb-2"
            >
              Map Title
            </label>
            <input
              id="new-map-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled Realm"
              className="w-full h-11 px-3.5 rounded-xl bg-[#232329] border border-white/10 text-sm text-[#F4F2ED] focus:outline-none focus:border-[#C8923A]"
            />
          </div>

          {/* Starting Template */}
          <div>
            <div className="text-xs font-semibold text-[#A8A49B] mb-2">
              Starting Canvas
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TEMPLATE_OPTIONS.map((tpl) => {
                const Icon = tpl.icon;
                const active = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    aria-pressed={active}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[#C8923A]/15 border-[#C8923A] text-[#F4F2ED]'
                        : 'bg-[#222228] hover:bg-white/8 border-white/10 text-[#D4D0C8]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-[#C8923A] shrink-0" />
                      <span className="text-sm font-semibold">{tpl.label}</span>
                    </div>
                    <p className="text-xs text-[#9C988F] leading-snug">
                      {tpl.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Colour Theme Selector (All 10 themes) */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-semibold text-[#A8A49B]">
                Colour Theme
              </span>
              <span className="text-[11px] font-mono text-[#8A867E]">
                {THEME_LIST.length} themes
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {THEME_LIST.map((theme) => {
                const active = selectedTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedTheme(theme.id)}
                    aria-pressed={active}
                    className={`p-2 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[#C8923A]/15 border-[#C8923A] text-[#F4F2ED]'
                        : 'bg-[#222228] hover:bg-white/8 border-white/8 text-[#C8C4BC]'
                    }`}
                  >
                    <div className="h-6 w-full rounded-md overflow-hidden border border-white/15 grid grid-cols-4 mb-1.5">
                      <div style={{ backgroundColor: theme.oceanBase }} />
                      <div style={{ backgroundColor: theme.landBase }} />
                      <div style={{ backgroundColor: theme.coastInk }} />
                      <div style={{ backgroundColor: theme.accentSeal }} />
                    </div>
                    <div className="text-[11px] font-medium truncate">
                      {theme.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {importError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-200"
            >
              {importError}
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-3.5 rounded-lg bg-[#222228] hover:bg-white/10 border border-white/10 text-xs font-medium text-[#D4D0C8] flex items-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4 text-[#C8923A]" />
              <span>Import Saved Map</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".cartograph,.json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-lg bg-white/6 hover:bg-white/10 text-xs font-medium text-[#D4D0C8] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#C8923A] hover:bg-[#D6A049] text-[#14120F] text-xs font-semibold transition-colors"
              >
                Create Map
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
