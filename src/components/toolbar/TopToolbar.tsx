import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  ChevronDown,
  Cpu,
  Download,
  Eye,
  FolderOpen,
  ImageDown,
  Pencil,
  RotateCcw,
  Sparkles,
  Upload,
  Waypoints,
  Wrench,
  Zap,
} from 'lucide-react';
import type { ViewMode } from '../../types/architecture';
import { useLanguage } from '../../context/LanguageContext';

interface TopToolbarProps {
  projectTitle: string;
  onProjectTitleChange: (title: string) => void;
  connectivityOnly: boolean;
  onToggleConnectivityOnly: () => void;
  showPowerLines: boolean;
  onTogglePowerLines: () => void;
  powerEdgeCount: number;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  nodeCount: number;
  edgeCount: number;
  lastSavedAt: string | null;
  onOpenAiImport: () => void;
  onLoadExample: () => void;
  onRequestReset: () => void;
  onExportJson: () => void;
  onExportPng: () => void;
  onImportJsonFile: (file: File) => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  projectTitle,
  onProjectTitleChange,
  connectivityOnly,
  onToggleConnectivityOnly,
  showPowerLines,
  onTogglePowerLines,
  powerEdgeCount,
  viewMode,
  onViewModeChange,
  nodeCount,
  edgeCount,
  lastSavedAt,
  onOpenAiImport,
  onLoadExample,
  onRequestReset,
  onExportJson,
  onExportPng,
  onImportJsonFile,
}) => {
  const { lang, setLang, t } = useLanguage();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(projectTitle);
  const [showFileMenu, setShowFileMenu] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileMenuRef = useRef<HTMLDivElement>(null);

  const isEditMode = viewMode === 'edit';

  useEffect(() => {
    setDraftTitle(projectTitle);
  }, [projectTitle]);

  useEffect(() => {
    if (!isEditMode) {
      setIsEditingTitle(false);
      setShowFileMenu(false);
    }
  }, [isEditMode]);

  useEffect(() => {
    if (isEditingTitle && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditingTitle]);

  // Close file dropdown on outside click or Escape
  useEffect(() => {
    if (!showFileMenu) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (fileMenuRef.current && !fileMenuRef.current.contains(event.target as Node)) {
        setShowFileMenu(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowFileMenu(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [showFileMenu]);

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onProjectTitleChange(trimmed);
    } else {
      setDraftTitle(projectTitle);
    }
    setIsEditingTitle(false);
  };

  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-3 flex items-center justify-between gap-2.5 z-30">
      {/* Left: Brand & Readable Inline-Editable Project Title */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-sm shrink-0">
          <Cpu className="w-4.5 h-4.5 text-emerald-400" />
        </div>

        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {isEditingTitle && isEditMode ? (
            <input
              ref={inputRef}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle();
                if (e.key === 'Escape') {
                  setDraftTitle(projectTitle);
                  setIsEditingTitle(false);
                }
              }}
              aria-label={t.toolbar.projectTitleAria}
              className="text-[13.5px] font-bold text-slate-900 bg-slate-50 border border-indigo-400 rounded-md px-2 py-0.5 outline-none w-full max-w-[280px]"
            />
          ) : isEditMode ? (
            <button
              type="button"
              onClick={() => setIsEditingTitle(true)}
              title={t.toolbar.editProjectTitle}
              className="group flex items-center gap-1.5 px-1.5 py-1 -ml-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer min-w-0 max-w-full"
            >
              <span className="text-[13.5px] font-bold text-slate-900 truncate">
                {projectTitle}
              </span>
              <Pencil className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </button>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[14px] font-bold text-slate-900 truncate">
                {projectTitle}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-semibold shrink-0 whitespace-nowrap">
                <Eye className="w-3 h-3" />
                {t.toolbar.viewerBadge}
              </span>
            </div>
          )}

          {isEditMode && lastSavedAt && (
            <span
              className="hidden 2xl:inline-flex items-center gap-1 text-[11px] text-slate-400 shrink-0 ml-1 whitespace-nowrap"
              title={`${t.toolbar.savedTooltip} (${lastSavedAt})`}
            >
              <Check className="w-3 h-3 text-emerald-500" />
              {t.toolbar.saved}
            </span>
          )}
        </div>
      </div>

      {/* Right: Streamlined Controls + KO | EN Switch */}
      <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
        {/* Group 1: Compact View Filters */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            role="switch"
            aria-checked={showPowerLines}
            onClick={onTogglePowerLines}
            className={[
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap',
              showPowerLines
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800',
            ].join(' ')}
            title={
              showPowerLines
                ? t.toolbar.powerTooltipOn
                : t.toolbar.powerTooltipOff(powerEdgeCount)
            }
          >
            <Zap
              className={[
                'w-3.5 h-3.5 shrink-0',
                showPowerLines ? 'text-red-500' : 'text-slate-400',
              ].join(' ')}
            />
            <span>{t.toolbar.powerLines}</span>
            {!showPowerLines && powerEdgeCount > 0 && (
              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1 rounded">
                {t.toolbar.powerHiddenPrefix} {powerEdgeCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={connectivityOnly}
            onClick={onToggleConnectivityOnly}
            className={[
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap',
              connectivityOnly
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300',
            ].join(' ')}
            title={t.toolbar.connectivityTooltip}
          >
            <Waypoints
              className={[
                'w-3.5 h-3.5 shrink-0',
                connectivityOnly ? 'text-indigo-600' : 'text-slate-400',
              ].join(' ')}
            />
            <span>{t.toolbar.connectivityOnly}</span>
          </button>
        </div>

        <div className="h-5 w-px bg-slate-200" />

        {/* Group 2: View Mode Switch */}
        <div
          role="group"
          aria-label={t.toolbar.viewSwitchAria}
          className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('edit')}
            aria-pressed={isEditMode}
            className={[
              'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap',
              isEditMode
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800',
            ].join(' ')}
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span>{t.toolbar.editMode}</span>
          </button>

          <button
            type="button"
            onClick={() => onViewModeChange('view')}
            aria-pressed={!isEditMode}
            className={[
              'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap',
              !isEditMode
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800',
            ].join(' ')}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>{t.toolbar.cleanView}</span>
          </button>
        </div>

        {/* Clean View Mode Quick PNG Export */}
        {!isEditMode && (
          <button
            type="button"
            onClick={onExportPng}
            disabled={nodeCount === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            title={t.toolbar.exportPngTooltip}
          >
            <ImageDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>{t.toolbar.exportPngShort}</span>
          </button>
        )}

        {/* Group 3 & 4 (Edit Mode): AI Code Analysis CTA + Unified File Dropdown */}
        {isEditMode && (
          <>
            <button
              type="button"
              onClick={onOpenAiImport}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[12px] font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              title={t.toolbar.aiImportTooltip}
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>{t.toolbar.aiImport}</span>
            </button>

            <div className="relative" ref={fileMenuRef}>
              <button
                type="button"
                onClick={() => setShowFileMenu((v) => !v)}
                aria-expanded={showFileMenu}
                aria-haspopup="menu"
                className={[
                  'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  showFileMenu
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50',
                ].join(' ')}
              >
                <FolderOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{t.toolbar.fileMenu}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {showFileMenu && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-60 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50"
                >
                  <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{t.toolbar.currentDiagram}</span>
                    <span className="font-mono font-semibold text-slate-700">
                      {t.toolbar.nodeEdgeCount(nodeCount, edgeCount)}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowFileMenu(false);
                      onLoadExample();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[12.5px] font-medium text-indigo-700 hover:bg-indigo-50/70 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>{t.toolbar.loadExample}</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    disabled={nodeCount === 0}
                    onClick={() => {
                      setShowFileMenu(false);
                      onExportPng();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ImageDown className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t.toolbar.exportPngMenu}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowFileMenu(false);
                      onExportJson();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>{t.toolbar.exportJsonMenu}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowFileMenu(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>{t.toolbar.importJsonMenu}</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    disabled={nodeCount === 0 && edgeCount === 0}
                    onClick={() => {
                      setShowFileMenu(false);
                      onRequestReset();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[12.5px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>{t.toolbar.resetCanvasMenu}</span>
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                aria-label={t.toolbar.importJsonAria}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onImportJsonFile(file);
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </>
        )}

        {/* Group 5: Language Toggle [KO | EN] */}
        <div
          role="group"
          aria-label="Language"
          className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200 ml-0.5"
        >
          <button
            type="button"
            onClick={() => setLang('ko')}
            aria-pressed={lang === 'ko'}
            className={[
              'px-2 py-1 rounded-md text-[11px] font-bold tracking-tight transition-all cursor-pointer',
              lang === 'ko'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800',
            ].join(' ')}
          >
            KO
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            aria-pressed={lang === 'en'}
            className={[
              'px-2 py-1 rounded-md text-[11px] font-bold tracking-tight transition-all cursor-pointer',
              lang === 'en'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800',
            ].join(' ')}
          >
            EN
          </button>
        </div>
      </div>
    </header>
  );
};
