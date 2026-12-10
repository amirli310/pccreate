import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { HardwarePart, PartCategory } from '../types/hardware';
import { AVAILABILITY_LABELS, CATEGORY_LABELS, formatToman } from '../utils/persian';
import { Breadcrumb, EmptyState, PartImage } from '../components/SharedUI';

const COMPARE_CATEGORIES: PartCategory[] = [
  'cpu',
  'gpu',
  'motherboard',
  'ram',
  'ssd',
  'hdd',
  'psu',
  'case',
  'cooler',
  'monitor',
  'keyboard',
  'mouse',
];

function getCompareRows(category: PartCategory): Array<{ label: string; getValue: (p: HardwarePart) => string }> {
  const base: Array<{ label: string; getValue: (p: HardwarePart) => string }> = [
    { label: 'برند', getValue: (p) => p.brand },
    { label: 'قیمت تخمینی', getValue: (p) => formatToman(p.priceToman) },
    { label: 'وضعیت موجودی', getValue: (p) => AVAILABILITY_LABELS[p.availability] ?? p.availability },
  ];

  switch (category) {
    case 'cpu':
      return [
        ...base,
        { label: 'سوکت (Socket)', getValue: (p) => p.specs.socket || '—' },
        { label: 'معماری', getValue: (p) => p.specs.architecture || '—' },
        { label: 'تعداد هسته / رشته', getValue: (p) => `${p.specs.cores ?? '—'} / ${p.specs.threads ?? '—'}` },
        { label: 'فرکانس پایه / بوست', getValue: (p) => `${p.specs.baseClockGhz ?? '—'} / ${p.specs.boostClockGhz ?? '—'} GHz` },
        { label: 'توان حرارتی (TDP)', getValue: (p) => (p.specs.tdpW ? `${p.specs.tdpW} W` : '—') },
        { label: 'حافظه پشتیبانی‌شده', getValue: (p) => p.specs.supportedMemory?.join(' / ') || '—' },
        { label: 'گرافیک مجتمع', getValue: (p) => p.specs.integratedGraphics || '—' },
      ];
    case 'gpu':
      return [
        ...base,
        { label: 'حافظه VRAM', getValue: (p) => (p.specs.vramGb ? `${p.specs.vramGb} GB` : '—') },
        { label: 'نوع حافظه', getValue: (p) => p.specs.vramType || '—' },
        { label: 'معماری', getValue: (p) => p.specs.architecture || '—' },
        { label: 'توان مصرفی (TDP)', getValue: (p) => (p.specs.tdpW ? `${p.specs.tdpW} W` : '—') },
        { label: 'طول کارت', getValue: (p) => (p.specs.lengthMm ? `${p.specs.lengthMm} mm` : '—') },
        { label: 'رابط اتصال', getValue: (p) => p.specs.interface || '—' },
        { label: 'کانکتور برق', getValue: (p) => p.specs.powerConnector || '—' },
      ];
    case 'motherboard':
      return [
        ...base,
        { label: 'سوکت', getValue: (p) => p.specs.socket || '—' },
        { label: 'چیپست', getValue: (p) => p.specs.chipset || '—' },
        { label: 'فرم‌فکتور', getValue: (p) => p.specs.formFactor || '—' },
        { label: 'نوع رم', getValue: (p) => p.specs.ramType || '—' },
        { label: 'اسلات رم / حداکثر', getValue: (p) => `${p.specs.ramSlots ?? '—'} اسلات / ${p.specs.maxRamGb ?? '—'} GB` },
        { label: 'تعداد اسلات M.2', getValue: (p) => String(p.specs.m2Slots ?? '—') },
        { label: 'تعداد پورت SATA', getValue: (p) => String(p.specs.sataPorts ?? '—') },
        { label: 'پورت‌ها و امکانات', getValue: (p) => p.specs.portsSummary || '—' },
      ];
    case 'ram':
      return [
        ...base,
        { label: 'نسل رم', getValue: (p) => p.specs.ramType || '—' },
        { label: 'ظرفیت کل', getValue: (p) => (p.specs.capacityGb ? `${p.specs.capacityGb} GB` : '—') },
        { label: 'تعداد ماژول', getValue: (p) => String(p.specs.modulesCount ?? '—') },
        { label: 'فرکانس', getValue: (p) => (p.specs.speedMhz ? `${p.specs.speedMhz} MHz` : '—') },
        { label: 'تاخیر (CL)', getValue: (p) => (p.specs.clLatency ? `CL${p.specs.clLatency}` : '—') },
      ];
    case 'ssd':
    case 'hdd':
      return [
        ...base,
        { label: 'رابط', getValue: (p) => p.specs.interface || '—' },
        { label: 'ظرفیت', getValue: (p) => (p.specs.capacityGb ? `${p.specs.capacityGb} GB` : '—') },
        { label: 'سرعت خواندن / RPM', getValue: (p) => (p.specs.readMbS ? `${p.specs.readMbS} MB/s` : p.specs.rpm ? `${p.specs.rpm} RPM` : '—') },
      ];
    case 'psu':
      return [
        ...base,
        { label: 'توان خروجی', getValue: (p) => (p.specs.wattage ? `${p.specs.wattage} W` : '—') },
        { label: 'گواهینامه راندمان', getValue: (p) => p.specs.efficiency || '—' },
        { label: 'نوع کابل‌کشی', getValue: (p) => p.specs.modular || '—' },
        { label: 'کانکتور 16-Pin 12VHPWR', getValue: (p) => String(p.specs.pcie16PinCount ?? 0) },
      ];
    case 'case':
      return [
        ...base,
        { label: 'فرم‌فکتور مادربرد', getValue: (p) => p.specs.supportedFormFactors?.join(', ') || '—' },
        { label: 'حداکثر طول گرافیک', getValue: (p) => (p.specs.maxGpuLengthMm ? `${p.specs.maxGpuLengthMm} mm` : '—') },
        { label: 'حداکثر ارتفاع کولر', getValue: (p) => (p.specs.maxCoolerHeightMm ? `${p.specs.maxCoolerHeightMm} mm` : '—') },
        { label: 'فن‌های پیش‌فرض', getValue: (p) => String(p.specs.includedFans ?? '—') },
      ];
    case 'cooler':
      return [
        ...base,
        { label: 'نوع خنک‌کننده', getValue: (p) => p.specs.coolerType || '—' },
        { label: 'ارتفاع / رادیاتور', getValue: (p) => (p.specs.radiatorMm ? `${p.specs.radiatorMm} mm` : p.specs.heightMm ? `${p.specs.heightMm} mm` : '—') },
        { label: 'حداکثر TDP قابل دفع', getValue: (p) => (p.specs.maxTdpW ? `${p.specs.maxTdpW} W` : '—') },
        { label: 'سوکت‌های پشتیبانی‌شده', getValue: (p) => p.specs.supportedSockets?.join(', ') || '—' },
      ];
    default:
      return [
        ...base,
        { label: 'توضیحات فنی', getValue: (p) => p.description || '—' },
      ];
  }
}

export const ComparePage: React.FC = () => {
  const { parts, searchParams } = useApp();
  const initialCat = (searchParams.get('category') as PartCategory) || 'cpu';
  const [category, setCategory] = useState<PartCategory>(
    COMPARE_CATEGORIES.includes(initialCat) ? initialCat : 'cpu'
  );
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [highlightDiff, setHighlightDiff] = useState(true);

  const categoryParts = useMemo(
    () => parts.filter((p) => p.category === category),
    [parts, category]
  );

  // Sync defaults when category changes or ?ids= provided
  useEffect(() => {
    const paramIds = searchParams
      .get('ids')
      ?.split(',')
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0);
    if (paramIds && paramIds.length > 0 && categoryParts.some((p) => paramIds.includes(p.id))) {
      const valid = paramIds.filter((id) => categoryParts.some((p) => p.id === id));
      if (valid.length === 1 && categoryParts.length > 1) {
        const second = categoryParts.find((p) => p.id !== valid[0]);
        setSelectedIds(second ? [valid[0], second.id] : valid);
      } else {
        setSelectedIds(valid.slice(0, 4));
      }
      return;
    }
    setSelectedIds(categoryParts.slice(0, 2).map((p) => p.id));
  }, [category, categoryParts.length]);

  const selectedParts = useMemo(
    () => selectedIds.map((id) => categoryParts.find((p) => p.id === id)).filter((p): p is HardwarePart => Boolean(p)),
    [selectedIds, categoryParts]
  );

  const rows = useMemo(() => getCompareRows(category), [category]);

  const addSlot = () => {
    if (selectedIds.length >= 4) return;
    const next = categoryParts.find((p) => !selectedIds.includes(p.id)) ?? categoryParts[0];
    if (next) setSelectedIds((prev) => [...prev, next.id]);
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'مقایسه قطعات' }]} />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202938] dark:text-white">
            مقایسه تخصصی قطعات
          </h1>
          <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
            حداقل ۲ و حداکثر ۴ قطعه از یک دسته را در جدول مشخصات فنی با هم مقایسه کنید.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={highlightDiff}
            onChange={(e) => setHighlightDiff(e.target.checked)}
            className="rounded text-[#277CEA]"
          />
          <span>برجسته‌سازی تفاوت‌های مهم</span>
        </label>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#171E29] border border-[#E4E9F1] dark:border-[#263142] mb-6">
        {COMPARE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-[#277CEA] text-white'
                : 'text-[#7A8595] hover:text-[#202938] dark:hover:text-white'
            }`}
          >
            {CATEGORY_LABELS[cat].split(' (')[0]}
          </button>
        ))}
      </div>

      {categoryParts.length < 2 ? (
        <EmptyState
          title="قطعه کافی در این دسته وجود ندارد"
          description="برای مقایسه در این دسته‌بندی، حداقل ۲ قطعه فعال در دیتابیس لازم است."
        />
      ) : (
        <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden">
          <div className="p-4 border-b border-[#E4E9F1] dark:border-[#263142] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#7A8595]">
              {selectedParts.length.toLocaleString('fa-IR')} از ۴ جایگاه مقایسه
            </span>
            {selectedIds.length < 4 && categoryParts.length > selectedIds.length && (
              <button
                type="button"
                onClick={addSlot}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#277CEA] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1d6ad1]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن قطعه به مقایسه</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right min-w-[680px]">
              <thead>
                <tr className="border-b border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C]">
                  <th className="p-4 w-44 font-bold text-[#7A8595]">مشخصه فنی</th>
                  {selectedParts.map((part, colIdx) => (
                    <th key={colIdx} className="p-4 align-top min-w-[200px]">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <PartImage src={part.imageUrl} alt={part.name} category={part.category} className="w-10 h-10" />
                          {selectedParts.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setSelectedIds((prev) => prev.filter((_, i) => i !== colIdx))}
                              aria-label={`حذف ${part.name} از مقایسه`}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <select
                          aria-label={`انتخاب قطعه ${colIdx + 1}`}
                          value={part.id}
                          onChange={(e) => {
                            const nextId = Number(e.target.value);
                            setSelectedIds((prev) => prev.map((id, i) => (i === colIdx ? nextId : id)));
                          }}
                          className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-2.5 py-2 text-xs font-bold"
                        >
                          {categoryParts.map((cp) => (
                            <option key={cp.id} value={cp.id}>
                              {cp.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E9F1] dark:divide-[#263142]">
                {rows.map((row) => {
                  const values = selectedParts.map((p) => row.getValue(p));
                  const hasDifference = new Set(values).size > 1;
                  return (
                    <tr
                      key={row.label}
                      className={
                        highlightDiff && hasDifference
                          ? 'bg-blue-50/40 dark:bg-blue-950/20'
                          : ''
                      }
                    >
                      <td className="p-4 font-semibold text-[#7A8595]">{row.label}</td>
                      {values.map((val, idx) => (
                        <td
                          key={idx}
                          className={`p-4 tabular-nums ${
                            highlightDiff && hasDifference
                              ? 'font-bold text-[#202938] dark:text-white'
                              : 'text-[#3B3D40] dark:text-slate-300'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
