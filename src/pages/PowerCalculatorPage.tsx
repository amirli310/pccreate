import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BuildSelection, PartCategory } from '../types/hardware';
import { calculatePower } from '../utils/hardwareEngine';
import { CATEGORY_LABELS } from '../utils/persian';
import { Breadcrumb } from '../components/SharedUI';

const POWER_CATEGORIES: PartCategory[] = ['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'hdd', 'cooler', 'case', 'psu'];

export const PowerCalculatorPage: React.FC = () => {
  const { parts, builderSelection } = useApp();
  const [selection, setSelection] = useState<BuildSelection>(() => builderSelection);
  const partsMap = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);

  const report = useMemo(() => calculatePower(selection), [selection]);

  const recommendedPsus = useMemo(
    () =>
      parts
        .filter((p) => p.category === 'psu' && (p.specs.wattage ?? 0) >= report.recommendedPsuWatts)
        .slice(0, 3),
    [parts, report.recommendedPsuWatts]
  );

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'محاسبه توان مصرفی سیستم' }]} />

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202938] dark:text-white">
          محاسبه‌گر توان مصرفی سیستم و انتخاب پاور
        </h1>
        <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
          محاسبه دقیق توان مصرفی پردازنده، کارت گرافیک و سایر قطعات همراه با حاشیه اطمینان ۳۰٪
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
            <h2 className="text-base font-bold">انتخاب قطعات سیستم</h2>
            {Object.values(builderSelection).some(Boolean) && (
              <button
                type="button"
                onClick={() => setSelection(builderSelection)}
                className="text-xs font-semibold text-[#277CEA] hover:underline"
              >
                بارگذاری از اسمبلر
              </button>
            )}
          </div>

          {POWER_CATEGORIES.map((cat) => {
            const catParts = parts.filter((p) => p.category === cat);
            return (
              <div key={cat}>
                <label htmlFor={`pwr-${cat}`} className="block text-xs font-semibold text-[#3B3D40] dark:text-slate-300 mb-1">
                  {CATEGORY_LABELS[cat]}
                </label>
                <select
                  id={`pwr-${cat}`}
                  value={selection[cat]?.id ?? ''}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setSelection((prev) => ({ ...prev, [cat]: id ? partsMap.get(id) ?? null : null }));
                  }}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs"
                >
                  <option value="">— انتخاب نشده —</option>
                  {catParts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.specs.tdpW ? ` (${p.specs.tdpW}W TDP)` : p.specs.wattage ? ` (${p.specs.wattage}W)` : ''}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <div className="flex items-center gap-2 text-sm font-bold pb-4 border-b border-[#E4E9F1] dark:border-[#263142]">
              <Zap className="w-5 h-5 text-[#277CEA]" />
              <span>نتیجه محاسبه توان مصرفی</span>
            </div>

            <div className="grid grid-cols-2 gap-4 py-5 border-b border-[#E4E9F1] dark:border-[#263142]">
              <div className="rounded-xl bg-[#F5F7FB] dark:bg-[#0F141C] p-4">
                <div className="text-xs text-[#7A8595]">مصرف تخمینی کل</div>
                <div className="mt-1 text-2xl font-extrabold font-mono-tech text-[#202938] dark:text-white">
                  {report.totalEstimatedWatts} W
                </div>
              </div>
              <div className="rounded-xl bg-[#F5F7FB] dark:bg-[#0F141C] p-4">
                <div className="text-xs text-[#7A8595]">توان پیشنهادی پاور</div>
                <div className="mt-1 text-2xl font-extrabold font-mono-tech text-[#277CEA]">
                  {report.recommendedPsuWatts > 0 ? `${report.recommendedPsuWatts} W` : '—'}
                </div>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#7A8595]">توان تخمینی پردازنده (CPU)</span>
                <span className="font-bold font-mono-tech">{report.cpuWatts} W</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A8595]">توان تخمینی کارت گرافیک (GPU)</span>
                <span className="font-bold font-mono-tech">{report.gpuWatts} W</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#7A8595]">توان سایر قطعات (مادربرد، رم، درایو و فن‌ها)</span>
                <span className="font-bold font-mono-tech">{report.otherWatts} W</span>
              </div>

              {report.selectedPsuWatts !== null && (
                <div className="pt-3 border-t border-[#E4E9F1] dark:border-[#263142] flex items-center justify-between">
                  <span className="font-semibold">حاشیه اطمینان پاور انتخابی ({report.selectedPsuWatts}W)</span>
                  <span
                    className={`font-extrabold font-mono-tech ${
                      (report.headroomPercent ?? 0) < 20 ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  >
                    {report.headroomWatts !== null ? `${report.headroomWatts}W (${report.headroomPercent}%)` : '—'}
                  </span>
                </div>
              )}
            </div>

            {report.notes.length > 0 && (
              <div className="pt-3 border-t border-[#E4E9F1] dark:border-[#263142] space-y-1.5">
                {report.notes.map((n, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-[#7A8595]">
                    {report.hasMissingData ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#277CEA] shrink-0 mt-0.5" />
                    )}
                    <span>{n}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {recommendedPsus.length > 0 && report.recommendedPsuWatts > 0 && (
            <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
              <h3 className="text-sm font-bold mb-3">پاورهای مناسب از دیتابیس سایت</h3>
              <div className="space-y-2">
                {recommendedPsus.map((psu) => (
                  <div
                    key={psu.id}
                    className="flex items-center justify-between rounded-xl border border-[#E4E9F1] dark:border-[#263142] px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold">{psu.name}</span>
                    <span className="font-mono-tech text-[#277CEA] font-bold">{psu.specs.wattage}W</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
