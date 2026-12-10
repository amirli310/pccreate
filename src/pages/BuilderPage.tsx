import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Share2,
  ShieldAlert,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { HardwarePart, PartCategory } from '../types/hardware';
import {
  calculateBuildTotal,
  calculatePower,
  checkCompatibility,
} from '../utils/hardwareEngine';
import {
  AVAILABILITY_LABELS,
  BUILDER_STEPS,
  CATEGORY_LABELS,
  formatToman,
  normalizePersian,
} from '../utils/persian';
import {
  Breadcrumb,
  CompatibilityStatusText,
  PartImage,
  formatQuickSpecs,
} from '../components/SharedUI';

export const BuilderPage: React.FC = () => {
  const {
    parts,
    builderSelection,
    setBuilderPart,
    clearBuilder,
    loadSystemToBuilder,
    searchParams,
    apiFetch,
    showToast,
    user,
  } = useApp();

  const [pickerCategory, setPickerCategory] = useState<PartCategory | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerBrand, setPickerBrand] = useState('all');
  const [onlyCompatible, setOnlyCompatible] = useState(true);
  const [buildTitle, setBuildTitle] = useState('سیستم سفارشی من');
  const [buildNotes, setBuildNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedShareUrl, setSavedShareUrl] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());

  // Load shared build if ?share=<code>
  useEffect(() => {
    const shareCode = searchParams.get('share');
    if (!shareCode) return;
    fetch(`/api/builds/${encodeURIComponent(shareCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.parts) {
          loadSystemToBuilder(data.parts);
          if (data.build?.title) setBuildTitle(data.build.title);
          showToast(`سیستم اشتراکی «${data.build?.title ?? shareCode}» بارگذاری شد.`, 'info');
        }
      })
      .catch(() => {});
  }, [searchParams]);

  // Load user favorites if logged in
  useEffect(() => {
    if (!user) return;
    apiFetch('/api/profile/data')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.favorites) {
          setFavoriteIds(new Set(data.favorites.map((p: HardwarePart) => p.id)));
        }
      })
      .catch(() => {});
  }, [user, apiFetch]);

  const compatReport = useMemo(
    () => checkCompatibility(builderSelection, parts),
    [builderSelection, parts]
  );
  const powerReport = useMemo(() => calculatePower(builderSelection), [builderSelection]);
  const totalPrice = useMemo(() => calculateBuildTotal(builderSelection), [builderSelection]);
  const selectedCount = useMemo(
    () => Object.values(builderSelection).filter(Boolean).length,
    [builderSelection]
  );

  // Picker filtering
  const pickerParts = useMemo(() => {
    if (!pickerCategory) return [];
    const q = normalizePersian(pickerSearch);
    return parts
      .filter((p) => p.category === pickerCategory)
      .filter((p) => (pickerBrand === 'all' ? true : p.brand === pickerBrand))
      .filter((p) => {
        if (!q) return true;
        return normalizePersian(`${p.name} ${p.brand} ${p.description} ${JSON.stringify(p.specs)}`).includes(q);
      })
      .map((p) => {
        const testSelection = { ...builderSelection, [pickerCategory]: p };
        const testReport = checkCompatibility(testSelection, parts);
        return {
          part: p,
          compatible: testReport.overallStatus !== 'ناسازگار',
          issues: testReport.issues.filter((i) => i.categories.includes(pickerCategory)),
        };
      })
      .filter((item) => (onlyCompatible ? item.compatible : true));
  }, [pickerCategory, parts, pickerBrand, pickerSearch, builderSelection, onlyCompatible]);

  const pickerBrands = useMemo(() => {
    if (!pickerCategory) return [];
    return Array.from(new Set(parts.filter((p) => p.category === pickerCategory).map((p) => p.brand)));
  }, [parts, pickerCategory]);

  const handleSaveBuild = async () => {
    if (selectedCount === 0) {
      showToast('ابتدا حداقل یک قطعه را به سیستم اضافه کنید.', 'error');
      return;
    }
    setSaving(true);
    try {
      const partIds: Partial<Record<PartCategory, number>> = {};
      for (const [cat, part] of Object.entries(builderSelection)) {
        if (part) partIds[cat as PartCategory] = part.id;
      }
      const res = await apiFetch('/api/builds', {
        method: 'POST',
        body: JSON.stringify({ title: buildTitle, notes: buildNotes, partIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'خطا در ذخیره سیستم', 'error');
        return;
      }
      const shareUrl = `${window.location.origin}/builder?share=${data.shareCode}`;
      setSavedShareUrl(shareUrl);
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('سیستم ذخیره شد و لینک اشتراک‌گذاری در حافظه کپی گردید.', 'success');
      } catch {
        showToast('سیستم با موفقیت ذخیره شد.', 'success');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async (partId: number) => {
    if (!user) {
      showToast('برای افزودن به علاقه‌مندی‌ها ابتدا وارد حساب کاربری شوید.', 'info');
      return;
    }
    const res = await apiFetch(`/api/profile/favorites/${partId}`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (data.favorited) next.add(partId);
        else next.delete(partId);
        return next;
      });
      showToast(data.favorited ? 'به علاقه‌مندی‌ها اضافه شد.' : 'از علاقه‌مندی‌ها حذف شد.', 'info');
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'اسمبل آنلاین کامپیوتر' }]} />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202938] dark:text-white">
            ابزار اسمبل آنلاین کامپیوتر
          </h1>
          <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
            انتخاب گام‌به‌گام قطعات، بررسی آنی سازگاری فنی و محاسبه دقیق قیمت و توان مصرفی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveBuild}
            disabled={saving || selectedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#277CEA] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1d6ad1] disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره و اشتراک‌گذاری'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-4 py-2.5 text-xs font-semibold hover:border-[#277CEA] disabled:opacity-50 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ / خروجی PDF</span>
          </button>
          <button
            type="button"
            onClick={() => {
              clearBuilder();
              setSavedShareUrl(null);
              showToast('لیست قطعات پاک شد.', 'info');
            }}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-4 py-2.5 text-xs font-semibold text-rose-600 hover:border-rose-300 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>پاک کردن همه</span>
          </button>
        </div>
      </div>

      {/* Saved Share Banner */}
      {savedShareUrl && (
        <div className="mb-6 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
            <Share2 className="w-4 h-4 shrink-0" />
            <span>لینک اشتراک‌گذاری سیستم آماده است:</span>
            <code className="font-mono-tech bg-white dark:bg-[#171E29] px-2 py-1 rounded border border-emerald-200 dark:border-emerald-800" dir="ltr">
              {savedShareUrl}
            </code>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(savedShareUrl);
              showToast('لینک کپی شد.', 'success');
            }}
            className="text-xs font-semibold text-[#277CEA] hover:underline"
          >
            کپی مجدد لینک
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Main 10-step selection list */}
        <div className="lg:col-span-8 space-y-4 print-container">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-5 no-print">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="build-title-input" className="block text-xs font-medium text-[#7A8595] mb-1">
                  نام پیکربندی سیستم
                </label>
                <input
                  id="build-title-input"
                  type="text"
                  value={buildTitle}
                  onChange={(e) => setBuildTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-sm focus:outline-none focus:border-[#277CEA]"
                />
              </div>
              <div>
                <label htmlFor="build-notes-input" className="block text-xs font-medium text-[#7A8595] mb-1">
                  یادداشت شخصی (اختیاری)
                </label>
                <input
                  id="build-notes-input"
                  type="text"
                  value={buildNotes}
                  onChange={(e) => setBuildNotes(e.target.value)}
                  placeholder="مثلاً سیستم گیمینگ 1440p..."
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-sm focus:outline-none focus:border-[#277CEA]"
                />
              </div>
            </div>
          </div>

          {BUILDER_STEPS.map((stepObj) => (
            <div
              key={stepObj.step}
              className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-5"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#F5F7FB] dark:bg-[#1E293B] text-xs font-bold tabular-nums text-[#277CEA] flex items-center justify-center">
                    {stepObj.step.toLocaleString('fa-IR')}
                  </span>
                  <h2 className="text-sm font-bold text-[#202938] dark:text-white">{stepObj.title}</h2>
                </div>
                <span className="text-xs text-[#7A8595]">
                  {stepObj.required ? 'ضروری' : 'اختیاری'}
                </span>
              </div>

              <div className="space-y-3">
                {stepObj.categories.map((cat) => {
                  const selected = builderSelection[cat];
                  return (
                    <div
                      key={cat}
                      className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB]/60 dark:bg-[#0F141C]/60 p-3.5"
                    >
                      {selected ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <PartImage
                              src={selected.imageUrl}
                              alt={selected.name}
                              category={cat}
                              className="w-12 h-12"
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] text-[#7A8595]">
                                {CATEGORY_LABELS[cat]} · {selected.brand}
                              </div>
                              <div className="text-sm font-bold text-[#202938] dark:text-white truncate">
                                {selected.name}
                              </div>
                              <div className="text-xs text-[#7A8595] dark:text-slate-400 mt-0.5">
                                {formatQuickSpecs(selected)}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <div className="text-sm font-extrabold tabular-nums text-[#277CEA]">
                              {formatToman(selected.priceToman)}
                            </div>
                            <div className="flex items-center gap-1.5 no-print">
                              <button
                                type="button"
                                onClick={() => {
                                  setPickerCategory(cat);
                                  setPickerSearch('');
                                  setPickerBrand('all');
                                }}
                                aria-label={`جایگزینی ${CATEGORY_LABELS[cat]}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-2.5 py-1.5 text-xs font-medium hover:border-[#277CEA]"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>جایگزین</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setBuilderPart(cat, null)}
                                aria-label={`حذف ${selected.name}`}
                                className="p-1.5 rounded-lg border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] text-rose-600 hover:border-rose-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-[#7A8595]">
                            {CATEGORY_LABELS[cat]} انتخاب نشده است
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setPickerCategory(cat);
                              setPickerSearch('');
                              setPickerBrand('all');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#277CEA] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1d6ad1] transition-colors no-print whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>انتخاب {CATEGORY_LABELS[cat].split(' (')[0]}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Sticky Summary & Live Compatibility Sidebar */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E4E9F1] dark:border-[#263142]">
              <span className="text-sm font-bold text-[#202938] dark:text-white">خلاصه سیستم</span>
              <CompatibilityStatusText status={compatReport.overallStatus} />
            </div>

            <div className="py-5 space-y-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#7A8595]">تعداد قطعات انتخاب‌شده</span>
                <span className="font-bold tabular-nums">{selectedCount.toLocaleString('fa-IR')} قطعه</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#7A8595]">مصرف تخمینی سیستم</span>
                <span className="font-bold tabular-nums font-mono-tech">
                  {powerReport.totalEstimatedWatts} W
                </span>
              </div>
              {powerReport.recommendedPsuWatts > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#7A8595]">پاور پیشنهادی حداقل</span>
                  <span className="font-bold tabular-nums font-mono-tech text-[#277CEA]">
                    {powerReport.recommendedPsuWatts} W
                  </span>
                </div>
              )}
              <div className="pt-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[#202938] dark:text-white">مجموع قیمت تخمینی</span>
                <span className="text-lg font-extrabold tabular-nums text-[#277CEA]">
                  {totalPrice > 0 ? formatToman(totalPrice) : '۰ تومان'}
                </span>
              </div>
            </div>

            {/* Compatibility Findings */}
            <div className="pt-4 space-y-3">
              <p className="text-xs leading-6 text-[#7A8595] dark:text-slate-400">
                {compatReport.summary}
              </p>

              {compatReport.issues.map((issue) => (
                <div
                  key={issue.id}
                  className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                    issue.severity === 'error'
                      ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/25'
                      : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25'
                  }`}
                >
                  <div className="flex items-start gap-2 font-bold text-[#202938] dark:text-white">
                    {issue.severity === 'error' ? (
                      <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <span>{issue.title}</span>
                  </div>
                  <p className="text-[#3B3D40] dark:text-slate-300 leading-5">{issue.explanation}</p>
                  <p className="text-[#7A8595] dark:text-slate-400 leading-5">
                    پیشنهاد اصلاح: {issue.suggestion}
                  </p>
                  {issue.replacements.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {issue.replacements.map((rep) => (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => {
                            setBuilderPart(rep.category, rep);
                            showToast(`قطعه ${rep.name} جایگزین شد.`, 'success');
                          }}
                          className="rounded-lg bg-white dark:bg-[#171E29] border border-[#E4E9F1] dark:border-[#263142] px-2.5 py-1 text-[11px] font-medium text-[#277CEA] hover:border-[#277CEA]"
                        >
                          جایگزین با: {rep.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {compatReport.passedChecks.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  {compatReport.passedChecks.map((check) => (
                    <div key={check} className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{check}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-4 text-xs text-[#7A8595] flex items-center gap-2 no-print">
            <Zap className="w-4 h-4 text-[#277CEA] shrink-0" />
            <span>
              قیمت‌ها جهت شبیه‌سازی آزمایشی ثبت شده‌اند؛ تمامی قوانین سازگاری بر اساس دیتابیس فنی واقعی بررسی می‌شوند.
            </span>
          </div>
        </aside>
      </div>

      {/* Part Picker Modal */}
      {pickerCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`انتخاب ${CATEGORY_LABELS[pickerCategory]}`}
          onClick={() => setPickerCategory(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E4E9F1] dark:border-[#263142]">
              <h3 className="text-base font-extrabold">
                انتخاب {CATEGORY_LABELS[pickerCategory]}
              </h3>
              <button
                type="button"
                onClick={() => setPickerCategory(null)}
                aria-label="بستن پنجره انتخاب قطعه"
                className="p-1.5 rounded-lg text-[#7A8595] hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filters */}
            <div className="p-4 border-b border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] grid gap-3 sm:grid-cols-12 items-center">
              <div className="sm:col-span-5 relative">
                <Search className="w-4 h-4 text-[#7A8595] absolute right-3 top-2.5" />
                <input
                  type="search"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="جستجوی نام یا مشخصات..."
                  aria-label="جستجوی قطعه"
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] pr-9 pl-3 py-2 text-xs focus:outline-none focus:border-[#277CEA]"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={pickerBrand}
                  onChange={(e) => setPickerBrand(e.target.value)}
                  aria-label="فیلتر برند"
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-3 py-2 text-xs"
                >
                  <option value="all">همه برندها</option>
                  {pickerBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <label className="sm:col-span-4 flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyCompatible}
                  onChange={(e) => setOnlyCompatible(e.target.checked)}
                  className="rounded border-[#E4E9F1] text-[#277CEA]"
                />
                <span>فقط قطعات سازگار</span>
              </label>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {pickerParts.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#7A8595]">
                  قطعه‌ای با این فیلترها یافت نشد. تیک «فقط قطعات سازگار» را بردارید یا عبارت جستجو را تغییر دهید.
                </div>
              ) : (
                pickerParts.map(({ part, compatible, issues }) => (
                  <div
                    key={part.id}
                    className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      compatible
                        ? 'border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29]'
                        : 'border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PartImage src={part.imageUrl} alt={part.name} category={part.category} className="w-12 h-12" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-[#7A8595]">
                          <span>{part.brand}</span>
                          <span>·</span>
                          <span>{AVAILABILITY_LABELS[part.availability] ?? part.availability}</span>
                          {!compatible && (
                            <>
                              <span>·</span>
                              <span className="text-rose-600 font-semibold">ناسازگار با انتخاب فعلی</span>
                            </>
                          )}
                        </div>
                        <div className="text-sm font-bold text-[#202938] dark:text-white truncate">
                          {part.name}
                        </div>
                        <div className="text-xs text-[#7A8595] mt-0.5">{formatQuickSpecs(part)}</div>
                        {!compatible && issues[0] && (
                          <div className="text-[11px] text-rose-600 mt-1">{issues[0].title}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <div className="text-sm font-extrabold tabular-nums text-[#277CEA]">
                        {formatToman(part.priceToman)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(part.id)}
                        aria-label={`افزودن ${part.name} به علاقه‌مندی`}
                        className={`p-2 rounded-xl border transition-colors ${
                          favoriteIds.has(part.id)
                            ? 'border-rose-300 text-rose-600 bg-rose-50 dark:bg-rose-950/30'
                            : 'border-[#E4E9F1] dark:border-[#263142] text-[#7A8595]'
                        }`}
                      >
                        <Heart className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBuilderPart(pickerCategory, part);
                          setPickerCategory(null);
                          showToast(`${part.name} به سیستم اضافه شد.`, 'success');
                        }}
                        className="rounded-xl bg-[#277CEA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d6ad1] transition-colors whitespace-nowrap"
                      >
                        انتخاب
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
