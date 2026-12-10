import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PartCategory, UsageType } from '../types/hardware';
import { generateRecommendations } from '../utils/hardwareEngine';
import { CATEGORY_LABELS, USAGE_LABELS, formatToman } from '../utils/persian';
import { Breadcrumb, CompatibilityStatusText, EmptyState } from '../components/SharedUI';

const DISPLAY_CATS: PartCategory[] = ['cpu', 'motherboard', 'gpu', 'ram', 'ssd', 'psu', 'case', 'cooler'];

export const RecommendationPage: React.FC = () => {
  const { parts, loadSystemToBuilder } = useApp();

  const [budgetM, setBudgetM] = useState<number>(65);
  const [usage, setUsage] = useState<UsageType>('gaming');
  const [resolution, setResolution] = useState<'1080p' | '1440p' | '4K'>('1440p');
  const [upgradeable, setUpgradeable] = useState<boolean>(true);
  const [priority, setPriority] = useState<'balanced' | 'cpu' | 'gpu'>('balanced');

  const options = useMemo(
    () =>
      generateRecommendations({
        budgetToman: budgetM * 1_000_000,
        usage,
        resolution,
        upgradeable,
        priority,
        parts,
      }),
    [budgetM, usage, resolution, upgradeable, priority, parts]
  );

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پیشنهاد سیستم براساس بودجه' }]} />

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202938] dark:text-white">
          پیشنهاد هوشمند سیستم براساس بودجه و کاربری
        </h1>
        <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
          تمامی پیکربندی‌ها مستقیماً از دیتابیس قطعات موجود تولید شده و از نظر سازگاری فنی کنترل می‌شوند.
        </p>
      </div>

      {/* Criteria Form */}
      <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 mb-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="budget-input" className="text-xs font-semibold">
                بودجه هدف (میلیون تومان)
              </label>
              <span className="text-sm font-extrabold tabular-nums text-[#277CEA]">
                {formatToman(budgetM * 1_000_000)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="budget-input"
                type="range"
                min={25}
                max={200}
                step={5}
                value={budgetM}
                onChange={(e) => setBudgetM(Number(e.target.value))}
                className="flex-1 accent-[#277CEA]"
              />
              <input
                type="number"
                min={20}
                max={300}
                value={budgetM}
                onChange={(e) => setBudgetM(Math.max(20, Number(e.target.value) || 20))}
                aria-label="عدد بودجه به میلیون تومان"
                className="w-20 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-2.5 py-2 text-xs font-bold tabular-nums text-center"
              />
            </div>
          </div>

          <div>
            <label htmlFor="usage-select" className="block text-xs font-semibold mb-1.5">
              نوع استفاده اصلی
            </label>
            <select
              id="usage-select"
              value={usage}
              onChange={(e) => setUsage(e.target.value as UsageType)}
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs"
            >
              {Object.entries(USAGE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="res-select" className="block text-xs font-semibold mb-1.5">
              رزولوشن هدف
            </label>
            <select
              id="res-select"
              value={resolution}
              onChange={(e) => setResolution(e.target.value as '1080p' | '1440p' | '4K')}
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs font-mono-tech"
            >
              <option value="1080p">1080p (Full HD)</option>
              <option value="1440p">1440p (QHD / 2K)</option>
              <option value="4K">4K (UHD)</option>
            </select>
          </div>

          <div>
            <label htmlFor="prio-select" className="block text-xs font-semibold mb-1.5">
              اولویت سخت‌افزاری
            </label>
            <select
              id="prio-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'balanced' | 'cpu' | 'gpu')}
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs"
            >
              <option value="balanced">متعادل (پیشنهاد هوشمند)</option>
              <option value="gpu">اولویت کارت گرافیک (GPU)</option>
              <option value="cpu">اولویت پردازنده (CPU)</option>
            </select>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#E4E9F1] dark:border-[#263142] flex items-center justify-between flex-wrap gap-3">
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={upgradeable}
              onChange={(e) => setUpgradeable(e.target.checked)}
              className="rounded text-[#277CEA]"
            />
            <span>اولویت‌دهی به پلتفرم قابل ارتقا در آینده (AM5 / DDR5 / پاور با حاشیه بیشتر)</span>
          </label>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#7A8595]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{options.length.toLocaleString('fa-IR')} پیکربندی سازگار یافت شد</span>
          </span>
        </div>
      </div>

      {/* Recommendations */}
      {options.length === 0 ? (
        <EmptyState
          title="پیکربندی متناسب با این بودجه در دیتابیس یافت نشد"
          description="بودجه را کمی افزایش دهید یا قطعات موجود در پنل مدیریت را بررسی کنید."
        />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-3">
            {options.map((opt, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
                    <span className="text-xs font-semibold text-[#277CEA]">پیشنهاد {(idx + 1).toLocaleString('fa-IR')}</span>
                    <CompatibilityStatusText status={opt.compatibilityStatus} />
                  </div>

                  <h2 className="mt-3 text-lg font-extrabold text-[#202938] dark:text-white">
                    {opt.tierTitle}
                  </h2>
                  <p className="mt-1 text-xs leading-6 text-[#7A8595] dark:text-slate-400">
                    {opt.tierDescription}
                  </p>

                  <div className="mt-4 rounded-xl bg-[#F5F7FB] dark:bg-[#0F141C] p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#7A8595]">مجموع قیمت</div>
                      <div className="text-base font-extrabold tabular-nums text-[#277CEA]">
                        {formatToman(opt.totalPrice)}
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="text-[11px] text-[#7A8595]">مصرف تخمینی</div>
                      <div className="text-xs font-bold font-mono-tech">{opt.estimatedWatts} W</div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {DISPLAY_CATS.map((cat) => {
                      const p = opt.parts[cat];
                      if (!p) return null;
                      return (
                        <div
                          key={cat}
                          className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#E4E9F1]/70 dark:border-[#263142]/70 last:border-0"
                        >
                          <span className="text-[#7A8595] shrink-0">{CATEGORY_LABELS[cat].split(' (')[0]}</span>
                          <span className="font-medium text-left truncate font-mono-tech" dir="ltr">
                            {p.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E4E9F1] dark:border-[#263142] space-y-2">
                    <div className="text-xs font-bold text-[#202938] dark:text-white">دلیل انتخاب قطعات:</div>
                    {opt.reasons.map((r) => (
                      <div key={r.category} className="flex items-start gap-1.5 text-[11px] leading-5 text-[#7A8595] dark:text-slate-400">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#277CEA] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#202938] dark:text-slate-200">{r.partName}: </strong>
                          {r.reason}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => loadSystemToBuilder(opt.parts)}
                  className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#277CEA] px-4 py-3 text-xs font-semibold text-white hover:bg-[#1d6ad1] transition-colors"
                >
                  <span>انتقال سیستم به اسمبلر</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Comparison table of generated options */}
          {options.length > 1 && (
            <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4E9F1] dark:border-[#263142]">
                <h3 className="text-base font-bold">مقایسه سریع پیکربندی‌های پیشنهادی</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead className="bg-[#F5F7FB] dark:bg-[#0F141C] text-[#7A8595]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">قطعه / معیار</th>
                      {options.map((o, i) => (
                        <th key={i} className="py-3 px-4 font-bold text-[#202938] dark:text-white">
                          {o.tierTitle}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E9F1] dark:divide-[#263142]">
                    <tr>
                      <td className="py-3 px-4 font-semibold text-[#7A8595]">مجموع قیمت</td>
                      {options.map((o, i) => (
                        <td key={i} className="py-3 px-4 font-bold tabular-nums text-[#277CEA]">
                          {formatToman(o.totalPrice)}
                        </td>
                      ))}
                    </tr>
                    {(['cpu', 'gpu', 'motherboard', 'ram', 'psu'] as PartCategory[]).map((cat) => (
                      <tr key={cat}>
                        <td className="py-3 px-4 font-semibold text-[#7A8595]">
                          {CATEGORY_LABELS[cat].split(' (')[0]}
                        </td>
                        {options.map((o, i) => (
                          <td key={i} className="py-3 px-4 font-mono-tech">
                            {o.parts[cat]?.name ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
