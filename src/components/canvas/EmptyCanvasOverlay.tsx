import React from 'react';
import { Cable, MousePointerClick, SlidersHorizontal, Sparkles } from 'lucide-react';
import { HardwareIcon } from '../icons/HardwareIcons';
import { useLanguage } from '../../context/LanguageContext';

interface EmptyCanvasOverlayProps {
  onLoadExample?: () => void;
  showExampleAction?: boolean;
}

export const EmptyCanvasOverlay: React.FC<EmptyCanvasOverlayProps> = ({
  onLoadExample,
  showExampleAction = true,
}) => {
  const { t } = useLanguage();

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10 p-6">
      <div className="max-w-md w-full rounded-2xl bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-lg px-7 py-6 text-center">
        {/* Mini Hardware Trio Preview */}
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-14 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shadow-xs">
            <HardwareIcon type="raspberry-pi" className="w-11 h-8" />
          </div>
          <div className="w-6 border-t-2 border-dashed border-violet-300" />
          <div className="w-14 h-11 rounded-xl bg-violet-50 border border-violet-200/80 flex items-center justify-center shadow-xs">
            <HardwareIcon type="net-mqtt" className="w-11 h-8" />
          </div>
          <div className="w-6 border-t-2 border-dashed border-slate-300" />
          <div className="w-14 h-11 rounded-xl bg-slate-100 border border-slate-300/80 flex items-center justify-center shadow-xs">
            <HardwareIcon type="esp32-mcu" className="w-11 h-8" />
          </div>
        </div>

        <h3 className="text-[16px] font-bold text-slate-900 tracking-tight">
          {t.empty.title}
        </h3>
        <p className="mt-1.5 text-[13.5px] text-slate-600 leading-relaxed">
          {t.empty.hint}
        </p>

        {/* Quick 3-step guide */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px] text-slate-500">
          <div className="flex flex-col items-center gap-1.5">
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <MousePointerClick className="w-3.5 h-3.5" />
            </span>
            <span>{t.empty.step1}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Cable className="w-3.5 h-3.5" />
            </span>
            <span>{t.empty.step2}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </span>
            <span>{t.empty.step3}</span>
          </div>
        </div>

        {showExampleAction && onLoadExample && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onLoadExample}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[12px] font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t.empty.loadExampleBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
