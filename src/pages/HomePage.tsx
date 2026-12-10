import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cpu,
  GitCompare,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Zap,
  Gauge,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Article, PartCategory, RecommendedSystem } from '../types/hardware';
import { CATEGORY_LABELS, CATEGORY_SHORT_LABELS, formatToman } from '../utils/persian';
import { CategoryIcon, PartImage } from '../components/SharedUI';

const ALL_CATEGORIES: PartCategory[] = [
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

export const HomePage: React.FC = () => {
  const { navigate, parts, loadSystemToBuilder, setSearchOpen } = useApp();
  const [systems, setSystems] = useState<RecommendedSystem[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [detailSystem, setDetailSystem] = useState<RecommendedSystem | null>(null);
  const [loadingHome, setLoadingHome] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/recommended-systems').then((r) => (r.ok ? r.json() : { systems: [] })),
      fetch('/api/articles').then((r) => (r.ok ? r.json() : { articles: [] })),
    ])
      .then(([sysData, artData]) => {
        setSystems(sysData.systems || []);
        setArticles((artData.articles || []).slice(0, 4));
      })
      .finally(() => setLoadingHome(false));
  }, []);

  const openInBuilder = (sys: RecommendedSystem) => {
    if (sys.parts) {
      loadSystemToBuilder(sys.parts);
      return;
    }
    const map = new Map(parts.map((p) => [p.id, p]));
    const selection: Record<string, any> = {};
    for (const [k, id] of Object.entries(sys.partIds)) {
      if (typeof id === 'number') selection[k] = map.get(id) ?? null;
    }
    loadSystemToBuilder(selection);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#277CEA] mb-3">
                پلتفرم تخصصی انتخاب و اسمبل سخت‌افزار
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.35] text-[#202938] dark:text-white sm:[text-wrap:balance]">
                سیستم بعدی‌ات رو با اطمینان انتخاب کن.
              </h1>
              <p className="mt-5 text-base leading-8 text-[#7A8595] dark:text-slate-300 max-w-xl">
                با ابزارهای pccreate قطعات دلخواهت رو انتخاب کن، سازگاری رو بررسی کن و کامپیوتر ایده‌آلت رو بساز.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/builder')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#277CEA] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1d6ad1] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>شروع اسمبل آنلاین</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/compatibility')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#1E293B] px-5 py-3.5 text-sm font-semibold text-[#202938] dark:text-slate-100 hover:border-[#277CEA] transition-colors whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-4 h-4 text-[#277CEA]" />
                  <span>بررسی سازگاری قطعات</span>
                </button>
              </div>

              <div className="mt-8 pt-5 border-t border-[#E4E9F1] dark:border-[#263142] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#7A8595] dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[#202938] dark:text-slate-200 font-medium hover:text-[#277CEA] whitespace-nowrap"
                >
                  <span>جستجو بین {parts.length.toLocaleString('fa-IR')} قطعه</span>
                  <span className="font-mono-tech text-[11px] text-[#7A8595]">(Ctrl+K)</span>
                </button>
                <span className="whitespace-nowrap">۱۳ قانون سازگاری فنی</span>
                <span className="whitespace-nowrap">بدون نیاز به ثبت‌نام</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C]">
                <img
                  src="/src/assets/images/hero_gaming_pc_1796938876526.jpg"
                  alt="کامپیوتر گیمینگ اسمبل‌شده با طراحی مدرن و خنک‌کننده مایع"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Tools (4 primary cards + 2 calculators row) */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#202938] dark:text-white">ابزارهای سریع اسمبل و انتخاب</h2>
            <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
              ابزارهای مهندسی برای بررسی دقیق سخت‌افزار بدون حدس و گمان
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => navigate('/power-calculator')}
              className="inline-flex items-center gap-1.5 text-[#277CEA] hover:underline whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              <span>محاسبه توان مصرفی پاور</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/fps-calculator')}
              className="inline-flex items-center gap-1.5 text-[#277CEA] hover:underline whitespace-nowrap"
            >
              <Gauge className="w-4 h-4" />
              <span>تخمین FPS بازی‌ها</span>
            </button>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'اسمبل آنلاین کامپیوتر',
              desc: 'انتخاب ۱۰ مرحله‌ای قطعات، محاسبه قیمت لحظه‌ای، خروجی PDF و لینک اشتراک‌گذاری.',
              icon: <Layers className="w-5 h-5" />,
              path: '/builder',
              cta: 'ساخت سیستم',
            },
            {
              title: 'بررسی سازگاری قطعات',
              desc: 'کنترل سوکت، نسخه بایوس، نسل رم، ابعاد کیس، طول گرافیک و کانکتورهای پاور.',
              icon: <ShieldCheck className="w-5 h-5" />,
              path: '/compatibility',
              cta: 'شروع بررسی',
            },
            {
              title: 'پیشنهاد سیستم براساس بودجه',
              desc: 'دریافت چند پیکربندی واقعی متناسب با بودجه، نوع کاربری و رزولوشن هدف.',
              icon: <SlidersHorizontal className="w-5 h-5" />,
              path: '/system-recommendation',
              cta: 'دریافت پیشنهاد',
            },
            {
              title: 'مقایسه قطعات',
              desc: 'مقایسه جدول‌به‌جدول ۲ تا ۴ قطعه هم‌دسته همراه با هایلایت تفاوت‌های مهم فنی.',
              icon: <GitCompare className="w-5 h-5" />,
              path: '/compare',
              cta: 'مقایسه فنی',
            },
          ].map((tool) => (
            <button
              key={tool.path}
              type="button"
              onClick={() => navigate(tool.path)}
              className="group text-right rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 hover:border-[#277CEA] transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#F5F7FB] dark:bg-[#1E293B] text-[#277CEA] flex items-center justify-center mb-4">
                  {tool.icon}
                </div>
                <h3 className="text-base font-bold text-[#202938] dark:text-white group-hover:text-[#277CEA] transition-colors">
                  {tool.title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-[#7A8595] dark:text-slate-400">
                  {tool.desc}
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#277CEA]">
                <span>{tool.cta}</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recommended Systems */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pb-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#202938] dark:text-white">سیستم‌های پیشنهادی کارشناسان</h2>
            <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
              پیکربندی‌های تست‌شده و آماده برای انتقال مستقیم به اسمبلر آنلاین
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/system-recommendation')}
            className="text-xs font-semibold text-[#277CEA] hover:underline whitespace-nowrap"
          >
            پیشنهاد هوشمند بر اساس بودجه شما ←
          </button>
        </div>

        {loadingHome ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-80 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {systems.map((sys) => {
              const coreParts = [
                sys.parts?.cpu?.name,
                sys.parts?.gpu?.name,
                sys.parts?.ram?.name,
              ].filter(Boolean);

              return (
                <article
                  key={sys.id}
                  className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#F5F7FB] dark:bg-[#0F141C] overflow-hidden border-b border-[#E4E9F1] dark:border-[#263142]">
                      {sys.imageUrl ? (
                        <img
                          src={sys.imageUrl}
                          alt={sys.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#277CEA]">
                          <Cpu className="w-10 h-10" />
                        </div>
                      )}
                    </div>
                    <div className="p-6">
                      <div className="text-xs text-[#7A8595] dark:text-slate-400 mb-1.5">
                        <span>{sys.usageLabel}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums font-semibold text-[#277CEA]">
                          {formatToman(sys.totalPrice || sys.targetBudgetToman)}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#202938] dark:text-white">{sys.title}</h3>
                      <p className="mt-2 text-xs leading-6 text-[#7A8595] dark:text-slate-400">
                        {sys.description}
                      </p>
                      {coreParts.length > 0 && (
                        <ul className="mt-4 pt-4 border-t border-[#E4E9F1] dark:border-[#263142] space-y-1.5 text-xs text-[#3B3D40] dark:text-slate-300 font-mono-tech" dir="ltr">
                          {coreParts.map((name, idx) => (
                            <li key={idx} className="truncate text-left">
                              {name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="px-6 pb-6 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openInBuilder(sys)}
                      className="flex-1 rounded-xl bg-[#277CEA] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1d6ad1] transition-colors whitespace-nowrap"
                    >
                      مشاهده در اسمبلر
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailSystem(sys)}
                      className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] px-4 py-2.5 text-xs font-semibold text-[#202938] dark:text-slate-200 hover:border-[#277CEA] transition-colors whitespace-nowrap"
                    >
                      مشاهده جزئیات
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Hardware Categories */}
      <section className="border-y border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] py-14">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <h2 className="text-2xl font-extrabold text-[#202938] dark:text-white">دسته‌بندی قطعات سخت‌افزاری</h2>
            <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
              مشاهده مشخصات فنی و مقایسه تخصصی قطعات در ۱۲ دسته‌بندی استاندارد
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {ALL_CATEGORIES.map((cat) => {
              const count = parts.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => navigate(`/compare?category=${cat}`)}
                  className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] p-4 text-right hover:border-[#277CEA] transition-colors"
                >
                  <div className="flex items-center justify-between text-[#277CEA] mb-3">
                    <CategoryIcon category={cat} className="w-5 h-5" />
                    <span className="text-[11px] font-mono-tech text-[#7A8595]">{CATEGORY_SHORT_LABELS[cat]}</span>
                  </div>
                  <div className="text-sm font-bold text-[#202938] dark:text-slate-100">
                    {CATEGORY_LABELS[cat].split(' (')[0]}
                  </div>
                  <div className="mt-1 text-xs text-[#7A8595] tabular-nums">
                    {count.toLocaleString('fa-IR')} مدل ثبت‌شده
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Guides & Articles */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#202938] dark:text-white">راهنما و مقالات تخصصی</h2>
            <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
              آموزش‌های کاربردی برای انتخاب صحیح پردازنده، پاور، رم و اسمبل اصولی
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/articles')}
            className="text-xs font-semibold text-[#277CEA] hover:underline whitespace-nowrap"
          >
            همه مقالات ←
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {articles.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => navigate(`/articles/${encodeURIComponent(art.slug)}`)}
              className="text-right rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden hover:border-[#277CEA] transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#F5F7FB] dark:bg-[#0F141C] overflow-hidden border-b border-[#E4E9F1] dark:border-[#263142]">
                {art.imageUrl ? (
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#277CEA]">
                    <Sparkles className="w-7 h-7" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#7A8595] dark:text-slate-400 mb-2">
                    <span>{art.category}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{art.readTimeMinutes.toLocaleString('fa-IR')} دقیقه مطالعه</span>
                  </div>
                  <h3 className="text-sm font-bold leading-6 text-[#202938] dark:text-white">
                    {art.title}
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-[#7A8595] dark:text-slate-400 line-clamp-2">
                    {art.excerpt}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recommended System Detail Modal */}
      {detailSystem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={detailSystem.title}
          onClick={() => setDetailSystem(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E9F1] dark:border-[#263142]">
              <div>
                <div className="text-xs text-[#7A8595] mb-1">{detailSystem.usageLabel}</div>
                <h3 className="text-lg font-extrabold text-[#202938] dark:text-white">
                  {detailSystem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailSystem(null)}
                aria-label="بستن جزئیات"
                className="p-1.5 rounded-lg text-[#7A8595] hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-7 text-[#7A8595] dark:text-slate-300">
              {detailSystem.description}
            </p>

            <div className="mt-5 space-y-2.5">
              {Object.entries(detailSystem.parts || {}).map(([cat, part]) => {
                if (!part) return null;
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E9F1] dark:border-[#263142] p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PartImage src={part.imageUrl} alt={part.name} category={part.category} className="w-10 h-10" />
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#7A8595]">{CATEGORY_LABELS[part.category]}</div>
                        <div className="text-sm font-semibold truncate">{part.name}</div>
                      </div>
                    </div>
                    <div className="text-xs font-bold tabular-nums text-[#277CEA] whitespace-nowrap">
                      {formatToman(part.priceToman)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-4 border-t border-[#E4E9F1] dark:border-[#263142] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#7A8595]">قیمت تخمینی کل</div>
                <div className="text-lg font-extrabold tabular-nums text-[#202938] dark:text-white">
                  {formatToman(detailSystem.totalPrice || detailSystem.targetBudgetToman)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const target = detailSystem;
                  setDetailSystem(null);
                  openInBuilder(target);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#277CEA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1d6ad1]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>انتقال به اسمبلر آنلاین</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
