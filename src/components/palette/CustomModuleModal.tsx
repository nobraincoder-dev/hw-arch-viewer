import React, { useEffect, useState } from 'react';
import { Check, Cpu, Grid3X3, LayoutGrid, Plus, X } from 'lucide-react';
import type { HardwareCategory, PortMode } from '../../types/architecture';
import { CATEGORY_STYLES, PALETTE_SECTIONS } from '../../constants/hardware';
import { CATEGORY_LABELS } from '../../i18n/translations';
import { useLanguage } from '../../context/LanguageContext';
import {
  CUSTOM_COLOR_PRESETS,
  inferCategoryFromName,
} from '../../utils/customModules';
import { HardwareIcon } from '../icons/HardwareIcons';

interface CustomModuleModalProps {
  initialName?: string;
  onCreate: (input: {
    name: string;
    category: HardwareCategory;
    accentColor: string;
    portMode: PortMode;
  }) => void;
  onClose: () => void;
}

export const CustomModuleModal: React.FC<CustomModuleModalProps> = ({
  initialName = '',
  onCreate,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const trimmedInitial = initialName.trim();
  const inferredCategory = trimmedInitial
    ? inferCategoryFromName(trimmedInitial)
    : 'board';

  const [name, setName] = useState(trimmedInitial);
  const [category, setCategory] = useState<HardwareCategory>(inferredCategory);
  const [accentColor, setAccentColor] = useState(
    CATEGORY_STYLES[inferredCategory].accentColor,
  );
  const [portMode, setPortMode] = useState<PortMode>('standard');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCategorySelect = (nextCat: HardwareCategory) => {
    setCategory(nextCat);
    if (accentColor === CATEGORY_STYLES[category].accentColor) {
      setAccentColor(CATEGORY_STYLES[nextCat].accentColor);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate({
      name: trimmed,
      category,
      accentColor,
      portMode,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-module-modal-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/80 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl text-white flex items-center justify-center shadow-xs shrink-0 transition-colors"
              style={{ backgroundColor: accentColor }}
            >
              <Cpu className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="custom-module-modal-title"
                className="text-[15px] font-bold text-slate-900 tracking-tight"
              >
                {t.customModal.title}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-slate-500">
                {t.customModal.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title={t.customModal.closeTitle}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto max-h-[75vh] thin-scrollbar">
          {/* Live Node Card Preview */}
          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 py-4 px-3 flex flex-col items-center justify-center">
            <div
              className={[
                'relative rounded-xl bg-white border border-slate-200 shadow-sm transition-all duration-200',
                portMode === 'multiport' ? 'w-[272px]' : 'w-[176px]',
              ].join(' ')}
            >
              {portMode === 'multiport' ? (
                <>
                  {Array.from({ length: 8 }).map((_, i) => (
                    <React.Fragment key={i}>
                      <span
                        style={{ left: `${10 + (i * 80) / 7}%` }}
                        className="absolute -top-1 -translate-x-1/2 w-2 h-2 rounded-[2px] bg-white border border-slate-400"
                      />
                      <span
                        style={{ left: `${10 + (i * 80) / 7}%` }}
                        className="absolute -bottom-1 -translate-x-1/2 w-2 h-2 rounded-[2px] bg-white border border-slate-400"
                      />
                    </React.Fragment>
                  ))}
                </>
              ) : (
                <>
                  <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-400" />
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-400" />
                  <span className="absolute top-1/2 -left-1 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-400" />
                  <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-400" />
                </>
              )}

              <div
                className="relative flex items-center justify-center px-3 pt-3 pb-2.5 rounded-t-[11px] border-b border-slate-100"
                style={{ backgroundColor: `${accentColor}14` }}
              >
                <span
                  className="absolute top-2 left-2.5 w-2 h-2 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <HardwareIcon
                  type="custom"
                  category={category}
                  customColor={accentColor}
                  className={portMode === 'multiport' ? 'w-[104px] h-[54px]' : 'w-[78px] h-[52px]'}
                />
              </div>

              <div className="px-3 py-2 text-center">
                <div className="text-[13px] font-semibold text-slate-900 truncate">
                  {name.trim() || t.customModal.previewPlaceholder}
                </div>
                <div className="mt-0.5 text-[10.5px] font-mono text-slate-500 truncate">
                  {portMode === 'multiport'
                    ? 'Custom · 16-Port'
                    : `Custom · ${CATEGORY_LABELS[lang][category]}`}
                </div>
              </div>
            </div>
          </div>

          {/* 1. Module Name */}
          <div>
            <label
              htmlFor="custom-module-name"
              className="block text-[12px] font-bold text-slate-700 mb-1.5"
            >
              {t.customModal.nameLabel} <span className="text-rose-500">*</span>
            </label>
            <input
              id="custom-module-name"
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.customModal.namePlaceholder}
              className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[13px] font-medium text-slate-900 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 transition-all"
            />
          </div>

          {/* 2. Category */}
          <div>
            <label className="block text-[12px] font-bold text-slate-700 mb-1.5">
              {t.customModal.categoryLabel}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {PALETTE_SECTIONS.map((sec) => {
                const st = CATEGORY_STYLES[sec.category];
                const active = category === sec.category;
                return (
                  <button
                    key={sec.category}
                    type="button"
                    onClick={() => handleCategorySelect(sec.category)}
                    className={[
                      'flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11.5px] font-semibold transition-all cursor-pointer text-left',
                      active
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-800 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50',
                    ].join(' ')}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: st.accentColor }}
                    />
                    <span className="truncate">{CATEGORY_LABELS[lang][sec.category]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Accent Color */}
          <div>
            <label className="block text-[12px] font-bold text-slate-700 mb-1.5">
              {t.customModal.colorLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {CUSTOM_COLOR_PRESETS.map((preset) => {
                const active = accentColor.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setAccentColor(preset.hex)}
                    title={preset.name}
                    aria-label={preset.hex}
                    className={[
                      'w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer border-2',
                      active
                        ? 'scale-110 border-slate-900 shadow-sm'
                        : 'border-white ring-1 ring-slate-200 hover:scale-105',
                    ].join(' ')}
                    style={{ backgroundColor: preset.hex }}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white drop-shadow-xs" />}
                  </button>
                );
              })}

              <label
                title={t.customModal.customColorTitle}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-mono font-medium text-slate-600 cursor-pointer"
              >
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
                />
                <span>{accentColor.toUpperCase()}</span>
              </label>
            </div>
          </div>

          {/* 4. Port Mode */}
          <div>
            <label className="block text-[12px] font-bold text-slate-700 mb-1.5">
              {t.customModal.portModeLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPortMode('standard')}
                className={[
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer',
                  portMode === 'standard'
                    ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50',
                ].join(' ')}
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-[12px] font-bold">{t.customModal.portStandardTitle}</div>
                  <div
                    className={[
                      'text-[10.5px]',
                      portMode === 'standard' ? 'text-slate-300' : 'text-slate-400',
                    ].join(' ')}
                  >
                    {t.customModal.portStandardSub}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPortMode('multiport')}
                className={[
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer',
                  portMode === 'multiport'
                    ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50',
                ].join(' ')}
              >
                <Grid3X3 className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-[12px] font-bold">{t.customModal.portWideTitle}</div>
                  <div
                    className={[
                      'text-[10.5px]',
                      portMode === 'multiport' ? 'text-slate-300' : 'text-slate-400',
                    ].join(' ')}
                  >
                    {t.customModal.portWideSub}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[12.5px] font-semibold text-slate-600 cursor-pointer"
          >
            {t.customModal.cancel}
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:pointer-events-none text-white text-[12.5px] font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.customModal.submit}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
