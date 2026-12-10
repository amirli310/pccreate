import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BuildSelection, PartCategory } from '../types/hardware';
import { checkCompatibility } from '../utils/hardwareEngine';
import { CATEGORY_LABELS, formatToman } from '../utils/persian';
import { Breadcrumb, CompatibilityStatusText } from '../components/SharedUI';

const COMPAT_CATEGORIES: PartCategory[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'ssd',
  'hdd',
  'psu',
  'case',
  'cooler',
];

export const CompatibilityPage: React.FC = () => {
  const { parts, builderSelection, loadSystemToBuilder, showToast } = useApp();
  const [selection, setSelection] = useState<BuildSelection>({});

  const partsById = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);

  const report = useMemo(() => checkCompatibility(selection, parts), [selection, parts]);

  const handleSelect = (cat: PartCategory, value: string) => {
    const id = Number(value);
    setSelection((prev) => ({
      ...prev,
      [cat]: id ? partsById.get(id) ?? null : null,
    }));
  };

  const loadSampleIncompatible = () => {
    const intelCpu = parts.find((p) => p.category === 'cpu' && p.specs.socket === 'LGA1700');
    const amdMb = parts.find((p) => p.category === 'motherboard' && p.specs.socket === 'AM5');
    if (intelCpu && amdMb) {
      setSelection({ cpu: intelCpu, motherboard: amdMb });
      showToast('یک نمونه ناسازگاری سوکت بارگذاری شد تا خروجی بررسی را مشاهده کنید.', 'info');
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'بررسی سازگاری قطعات' }]} />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202938] dark:text-white">
            ابزار مستقل بررسی سازگاری قطعات
          </h1>
          <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
            قطعات مورد نظر خود را انتخاب کنید تا سوکت، بایوس، رم، ابعاد کیس، توان پاور و پورت‌ها کنترل شوند.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {Object.values(builderSelection).some(Boolean) && (
            <button
              type="button"
              onClick={() => {
                setSelection(builderSelection);
                showToast('قطعات اسمبلر فعلی بارگذاری شدند.', 'info');
              }}
              className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-4 py-2 text-xs font-semibold hover:border-[#277CEA]"
            >
              بارگذاری از اسمبلر
            </button>
          )}
          <button
            type="button"
            onClick={loadSampleIncompatible}
            className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-4 py-2 text-xs font-semibold hover:border-[#277CEA]"
          >
            آزمایش نمونه ناسازگار
          </button>
          <button
            type="button"
            onClick={() => setSelection({})}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-3.5 py-2 text-xs font-semibold text-[#7A8595] hover:text-[#202938]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بازنشانی</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Part Selectors */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 space-y-4">
          <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
            انتخاب قطعات جهت بررسی
          </h2>

          {COMPAT_CATEGORIES.map((cat) => {
            const catParts = parts.filter((p) => p.category === cat);
            const selected = selection[cat];
            return (
              <div key={cat}>
                <label
                  htmlFor={`compat-select-${cat}`}
                  className="block text-xs font-semibold text-[#3B3D40] dark:text-slate-300 mb-1.5"
                >
                  {CATEGORY_LABELS[cat]}
                </label>
                <select
                  id={`compat-select-${cat}`}
                  value={selected?.id ?? ''}
                  onChange={(e) => handleSelect(cat, e.target.value)}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs focus:outline-none focus:border-[#277CEA]"
                >
                  <option value="">— انتخاب نشده —</option>
                  {catParts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatToman(p.priceToman)})
                    </option>
                  ))}
                </select>
              </div>
            );
          })}

          {Object.values(selection).some(Boolean) && (
            <button
              type="button"
              onClick={() => loadSystemToBuilder(selection)}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#277CEA] px-4 py-3 text-xs font-semibold text-white hover:bg-[#1d6ad1]"
            >
              <span>انتقال این ترکیب به اسمبلر آنلاین</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Report Output */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E9F1] dark:border-[#263142]">
              <div>
                <div className="text-xs text-[#7A8595] mb-1">وضعیت نهایی سازگاری</div>
                <CompatibilityStatusText status={report.overallStatus} />
              </div>
              <div className="text-xs text-[#7A8595] tabular-nums">
                {report.checkedRulesCount.toLocaleString('fa-IR')} قانون فنی بررسی شد
              </div>
            </div>

            <p className="mt-4 text-sm leading-7 text-[#3B3D40] dark:text-slate-300">
              {report.summary}
            </p>

            {/* Issues with exact explanations and one-click replacements */}
            {report.issues.length > 0 && (
              <div className="mt-6 space-y-4">
                <h3 className="text-sm font-bold text-[#202938] dark:text-white">
                  موارد نیازمند توجه و ناسازگاری‌ها
                </h3>
                {report.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className={`rounded-xl border p-4 space-y-2.5 ${
                      issue.status === 'ناسازگار'
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20'
                        : issue.status === 'نیازمند بررسی'
                        ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20'
                        : 'border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold">
                        {issue.status === 'ناسازگار' ? (
                          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                        ) : issue.status === 'نیازمند بررسی' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                          <HelpCircle className="w-4 h-4 text-[#7A8595] shrink-0" />
                        )}
                        <span>{issue.title}</span>
                      </div>
                      <span className="text-xs font-semibold text-[#7A8595]">{issue.status}</span>
                    </div>

                    <p className="text-xs leading-6 text-[#3B3D40] dark:text-slate-300">
                      <strong className="font-semibold">توضیح فنی: </strong>
                      {issue.explanation}
                    </p>
                    <p className="text-xs leading-6 text-[#7A8595] dark:text-slate-400">
                      <strong className="font-semibold">پیشنهاد اصلاح: </strong>
                      {issue.suggestion}
                    </p>

                    {issue.replacements.length > 0 && (
                      <div className="pt-2 border-t border-[#E4E9F1] dark:border-[#263142]">
                        <div className="text-[11px] font-semibold text-[#7A8595] mb-2">
                          قطعات جایگزین سازگار پیشنهادی:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {issue.replacements.map((rep) => (
                            <button
                              key={rep.id}
                              type="button"
                              onClick={() => {
                                setSelection((prev) => ({ ...prev, [rep.category]: rep }));
                                showToast(`${rep.name} جایگزین شد.`, 'success');
                              }}
                              className="rounded-lg bg-white dark:bg-[#171E29] border border-[#E4E9F1] dark:border-[#263142] px-3 py-1.5 text-xs font-medium text-[#277CEA] hover:border-[#277CEA]"
                            >
                              جایگزینی با {rep.name} ({formatToman(rep.priceToman)})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Passed Checks */}
            {report.passedChecks.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#E4E9F1] dark:border-[#263142]">
                <h3 className="text-sm font-bold text-[#202938] dark:text-white mb-3">
                  موارد تاییدشده
                </h3>
                <ul className="space-y-2">
                  {report.passedChecks.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
