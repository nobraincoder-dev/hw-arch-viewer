import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  GripVertical,
  Plus,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BuiltInHardwareType,
  CustomModuleTemplate,
  HardwareCategory,
} from '../../types/architecture';
import {
  CATEGORY_STYLES,
  HARDWARE_CATALOG,
  PALETTE_SECTIONS,
} from '../../constants/hardware';
import { CATEGORY_LABELS, HARDWARE_PART_I18N } from '../../i18n/translations';
import { useLanguage } from '../../context/LanguageContext';
import { HardwareIcon } from '../icons/HardwareIcons';

interface HardwarePaletteProps {
  customModules: CustomModuleTemplate[];
  onAddNode: (type: BuiltInHardwareType) => void;
  onAddCustomNode: (template: CustomModuleTemplate) => void;
  onDeleteCustomModule: (templateId: string) => void;
  onOpenCustomModal: (initialName?: string) => void;
}

export const HardwarePalette: React.FC<HardwarePaletteProps> = ({
  customModules,
  onAddNode,
  onAddCustomNode,
  onDeleteCustomModule,
  onOpenCustomModal,
}) => {
  const { lang, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedCustom, setCollapsedCustom] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<HardwareCategory, boolean>
  >({
    board: false,
    wiring: false,
    sensor: false,
    actuator: false,
    network: false,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const filteredCustomModules = useMemo(() => {
    if (!normalizedQuery) return customModules;
    return customModules.filter((m) => {
      const catKo = CATEGORY_LABELS.ko[m.category];
      const catEn = CATEGORY_LABELS.en[m.category];
      return `${m.name} ${m.subtitle ?? ''} ${catKo} ${catEn} custom 커스텀`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [customModules, normalizedQuery]);

  const filteredSections = useMemo(() => {
    return PALETTE_SECTIONS.map((section) => {
      const items = HARDWARE_CATALOG.filter((item) => {
        if (item.category !== section.category) return false;
        if (!normalizedQuery) return true;
        const enMeta = HARDWARE_PART_I18N[item.type];
        const haystack = [
          item.name,
          item.shortDesc,
          enMeta.enName,
          enMeta.enDesc,
          item.subtitle,
          item.defaultLabel,
          ...item.keywords,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      });
      return { ...section, items };
    }).filter((section) => section.items.length > 0);
  }, [normalizedQuery]);

  const totalCatalogCount = HARDWARE_CATALOG.length + customModules.length;
  const totalMatches = useMemo(
    () =>
      filteredCustomModules.length +
      filteredSections.reduce((sum, s) => sum + s.items.length, 0),
    [filteredCustomModules.length, filteredSections],
  );

  const hasExactNameMatch = useMemo(() => {
    if (!normalizedQuery) return true;
    const inBuiltIn = HARDWARE_CATALOG.some((item) => {
      const enName = HARDWARE_PART_I18N[item.type].enName.toLowerCase();
      return item.name.toLowerCase() === normalizedQuery || enName === normalizedQuery;
    });
    const inCustom = customModules.some(
      (item) => item.name.toLowerCase() === normalizedQuery,
    );
    return inBuiltIn || inCustom;
  }, [customModules, normalizedQuery]);

  const allCollapsed = useMemo(
    () =>
      PALETTE_SECTIONS.every((s) => collapsedCategories[s.category]) &&
      (customModules.length === 0 || collapsedCustom),
    [collapsedCategories, collapsedCustom, customModules.length],
  );

  const toggleCategory = (category: HardwareCategory) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const toggleAllCategories = () => {
    const nextState = !allCollapsed;
    setCollapsedCustom(nextState);
    setCollapsedCategories({
      board: nextState,
      wiring: nextState,
      sensor: nextState,
      actuator: nextState,
      network: nextState,
    });
  };

  const handleDragStart = (event: React.DragEvent, type: BuiltInHardwareType) => {
    event.dataTransfer.setData('application/hw-arch-type', type);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleCustomDragStart = (event: React.DragEvent, templateId: string) => {
    event.dataTransfer.setData('application/hw-arch-custom-id', templateId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleCreateFromSearch = () => {
    const query = searchQuery.trim();
    onOpenCustomModal(query);
    setSearchQuery('');
  };

  return (
    <aside className="w-[276px] shrink-0 h-full bg-white border-r border-slate-200 flex flex-col select-none z-20">
      {/* Palette Header + Search Box + Create Custom Module CTA */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-slate-100 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <h2 className="text-[13.5px] font-bold text-slate-800 tracking-tight truncate">
              {t.palette.title}
            </h2>
            <span className="text-[10.5px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full shrink-0">
              {isSearching
                ? `${totalMatches}/${totalCatalogCount}`
                : `${totalCatalogCount}${t.palette.countSuffix}`}
            </span>
          </div>

          {!isSearching && (
            <button
              type="button"
              onClick={toggleAllCategories}
              className="text-[11px] font-medium text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {allCollapsed ? t.palette.expandAll : t.palette.collapseAll}
            </button>
          )}
        </div>

        {/* Instant Part Search Filter */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.palette.searchPlaceholder}
            aria-label={t.palette.searchAria}
            className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[12px] text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              title={t.palette.clearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Always-accessible Create Custom Module Button */}
        <button
          type="button"
          onClick={() => onOpenCustomModal(searchQuery.trim())}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/55 hover:bg-indigo-50 hover:border-indigo-400 text-indigo-700 text-[11.5px] font-semibold transition-colors cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{t.palette.createCustomBtn}</span>
        </button>
      </div>

      {/* Categorized Collapsible Hardware Cards */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-3 py-2.5 space-y-2.5">
        {/* Quick Search-to-Create Prompt when searching for an unlisted part */}
        {isSearching && !hasExactNameMatch && (
          <button
            type="button"
            onClick={handleCreateFromSearch}
            className="w-full flex items-center gap-2 p-2.5 rounded-xl border border-indigo-300 bg-indigo-50/90 hover:bg-indigo-100/80 text-left transition-all cursor-pointer shadow-2xs"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-bold text-indigo-900 truncate">
                {t.palette.addSearchedCustom(searchQuery.trim())}
              </div>
              <div className="text-[10.5px] text-indigo-700/80 truncate">
                {t.palette.addSearchedCustomSub}
              </div>
            </div>
          </button>
        )}

        {/* Saved User Custom Modules Section */}
        {filteredCustomModules.length > 0 && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 overflow-hidden">
            <button
              type="button"
              onClick={() => setCollapsedCustom((v) => !v)}
              aria-expanded={!collapsedCustom || isSearching}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 hover:bg-indigo-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {!isSearching && collapsedCustom ? (
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                )}
                <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                <span className="text-[11.5px] font-bold text-indigo-900 truncate">
                  {t.palette.myCustomSection}
                </span>
              </div>
              <span className="text-[10px] font-semibold text-indigo-600 bg-white border border-indigo-200/80 px-1.5 py-0.2 rounded-full shrink-0">
                {filteredCustomModules.length}
              </span>
            </button>

            {(isSearching || !collapsedCustom) && (
              <div className="px-2 pb-2 pt-0.5 space-y-1.5">
                {filteredCustomModules.map((mod) => (
                  <div
                    key={mod.id}
                    draggable
                    onDragStart={(e) => handleCustomDragStart(e, mod.id)}
                    onClick={() => onAddCustomNode(mod)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onAddCustomNode(mod);
                      }
                    }}
                    className="group w-full flex items-center gap-2.5 p-1.5 rounded-xl border border-indigo-200/70 bg-white hover:border-indigo-300 hover:bg-slate-50/90 hover:shadow-xs active:scale-[0.985] transition-all text-left cursor-pointer"
                  >
                    <div
                      className="w-12 h-9 rounded-lg flex items-center justify-center shrink-0 border border-slate-100"
                      style={{ backgroundColor: `${mod.accentColor}16` }}
                    >
                      <HardwareIcon
                        type="custom"
                        category={mod.category}
                        customColor={mod.accentColor}
                        className="w-10 h-7"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-semibold text-slate-800 truncate">
                        {mod.name}
                      </div>
                      <div className="text-[10.5px] text-slate-500 truncate">
                        {CATEGORY_LABELS[lang][mod.category]} ·{' '}
                        {mod.portMode === 'multiport' ? t.palette.port16 : t.palette.port4}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomModule(mod.id);
                        }}
                        title={t.palette.deleteCustomTitle}
                        className="p-1 rounded-md text-slate-300 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-500 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <Plus className="w-3.5 h-3.5 text-indigo-500 hidden group-hover:block" />
                      <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:hidden" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Built-in 28 Hardware Parts */}
        {filteredSections.length === 0 && filteredCustomModules.length === 0 ? (
          <div className="py-6 px-3 text-center">
            <div className="text-[12px] font-medium text-slate-500">
              {t.palette.noMatchTitle}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {t.palette.noMatchHint}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-3 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11.5px] font-semibold text-slate-700 cursor-pointer"
            >
              {t.palette.showAllParts}
            </button>
          </div>
        ) : (
          filteredSections.map((section) => {
            const style = CATEGORY_STYLES[section.category];
            const isCollapsed = !isSearching && collapsedCategories[section.category];

            return (
              <div
                key={section.category}
                className="rounded-xl border border-slate-100 bg-slate-50/40 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleCategory(section.category)}
                  aria-expanded={!isCollapsed}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 hover:bg-slate-100/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: style.accentColor }}
                    />
                    <span className="text-[11.5px] font-bold text-slate-700 truncate">
                      {CATEGORY_LABELS[lang][section.category]}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 bg-white border border-slate-200/80 px-1.5 py-0.2 rounded-full shrink-0">
                    {section.items.length}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="px-2 pb-2 pt-0.5 space-y-1.5">
                    {section.items.map((item) => {
                      const partName =
                        lang === 'en' ? HARDWARE_PART_I18N[item.type].enName : item.name;
                      const partDesc =
                        lang === 'en' ? HARDWARE_PART_I18N[item.type].enDesc : item.shortDesc;

                      return (
                        <button
                          key={item.type}
                          type="button"
                          draggable
                          onDragStart={(e) => handleDragStart(e, item.type)}
                          onClick={() => onAddNode(item.type)}
                          className="group w-full flex items-center gap-2.5 p-1.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/90 hover:shadow-xs active:scale-[0.985] transition-all text-left cursor-pointer"
                        >
                          <div
                            className={[
                              'w-12 h-9 rounded-lg flex items-center justify-center shrink-0 border border-slate-100',
                              style.headerBg,
                            ].join(' ')}
                          >
                            <HardwareIcon type={item.type} className="w-10 h-7" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-[12px] font-semibold text-slate-800 truncate">
                              {partName}
                            </div>
                            <div className="text-[10.5px] text-slate-500 truncate">
                              {partDesc}
                            </div>
                          </div>

                          <div className="flex items-center text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0">
                            <Plus className="w-3.5 h-3.5 hidden group-hover:block" />
                            <GripVertical className="w-3.5 h-3.5 group-hover:hidden" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Tip */}
      <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/70 text-[10.5px] text-slate-500 leading-relaxed">
        <span className="font-semibold text-slate-600">{t.palette.tipLabel}</span>{' '}
        {t.palette.tipText}
      </div>
    </aside>
  );
};
