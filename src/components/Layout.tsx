import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Menu,
  Moon,
  Search,
  Sun,
  User,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Article, HardwarePart, RecommendedSystem } from '../types/hardware';
import { formatToman, CATEGORY_LABELS } from '../utils/persian';

interface SearchResults {
  parts: HardwarePart[];
  articles: Article[];
  systems: RecommendedSystem[];
  tools: Array<{ title: string; path: string }>;
}

const SearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, navigate, loadSystemToBuilder, parts: allParts } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults>({
    parts: [],
    articles: [],
    systems: [],
    tools: [],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ parts: [], articles: [], systems: [], tools: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as SearchResults;
          setResults(data);
        }
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  const hasAny =
    results.tools.length > 0 ||
    results.parts.length > 0 ||
    results.systems.length > 0 ||
    results.articles.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 backdrop-blur-xs p-4 pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="جستجوی سایت"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E4E9F1] dark:border-[#263142] px-4 py-3">
          <Search className="w-5 h-5 text-[#7A8595] shrink-0" />
          <label htmlFor="global-search-input" className="sr-only">
            جستجو در قطعات، مقالات، ابزارها و سیستم‌ها
          </label>
          <input
            id="global-search-input"
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو در قطعات، ابزارها، سیستم‌ها و مقالات (مثلاً RTX 4070 یا پاور)..."
            className="w-full bg-transparent text-sm text-[#202938] dark:text-slate-100 placeholder-[#7A8595] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="بستن جستجو"
            className="p-1.5 rounded-lg text-[#7A8595] hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          {!query.trim() && (
            <div className="text-xs text-[#7A8595] dark:text-slate-400 py-4 text-center">
              عبارت مورد نظر را بنویسید. پشتیبانی خودکار از حروف فارسی (ی/ک) و مدل‌های انگلیسی فعال است.
            </div>
          )}
          {loading && (
            <div className="text-xs text-[#7A8595] py-4 text-center">در حال جستجو...</div>
          )}
          {query.trim() && !loading && !hasAny && (
            <div className="text-sm text-[#7A8595] py-6 text-center">
              نتیجه‌ای برای «{query}» یافت نشد.
            </div>
          )}

          {results.tools.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-[#7A8595] mb-2">ابزارهای تخصصی</div>
              <div className="grid gap-1.5">
                {results.tools.map((tool) => (
                  <button
                    key={tool.path}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(tool.path);
                    }}
                    className="flex items-center justify-between w-full text-right rounded-xl px-3 py-2 text-sm text-[#202938] dark:text-slate-100 hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
                  >
                    <span>{tool.title}</span>
                    <span className="text-xs text-[#277CEA]">باز کردن</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.parts.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-[#7A8595] mb-2">قطعات سخت‌افزاری</div>
              <div className="grid gap-1.5">
                {results.parts.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/compare?category=${part.category}&ids=${part.id}`);
                    }}
                    className="flex items-center justify-between w-full text-right rounded-xl px-3 py-2 text-sm hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
                  >
                    <div>
                      <div className="font-medium text-[#202938] dark:text-slate-100">{part.name}</div>
                      <div className="text-xs text-[#7A8595]">
                        {CATEGORY_LABELS[part.category]} · {part.brand}
                      </div>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#277CEA]">
                      {formatToman(part.priceToman)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.systems.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-[#7A8595] mb-2">سیستم‌های پیشنهادی</div>
              <div className="grid gap-1.5">
                {results.systems.map((sys) => (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      const map = new Map(allParts.map((p) => [p.id, p]));
                      const selection: Record<string, HardwarePart | null> = {};
                      for (const [k, id] of Object.entries(sys.partIds)) {
                        if (typeof id === 'number') selection[k] = map.get(id) ?? null;
                      }
                      loadSystemToBuilder(selection);
                    }}
                    className="flex items-center justify-between w-full text-right rounded-xl px-3 py-2 text-sm hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
                  >
                    <div>
                      <div className="font-medium text-[#202938] dark:text-slate-100">{sys.title}</div>
                      <div className="text-xs text-[#7A8595]">{sys.usageLabel}</div>
                    </div>
                    <span className="text-xs text-[#277CEA]">باز کردن در اسمبلر</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.articles.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-[#7A8595] mb-2">مقالات و راهنما</div>
              <div className="grid gap-1.5">
                {results.articles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/articles/${encodeURIComponent(art.slug)}`);
                    }}
                    className="flex items-center justify-between w-full text-right rounded-xl px-3 py-2 text-sm hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
                  >
                    <span className="text-[#202938] dark:text-slate-100">{art.title}</span>
                    <span className="text-xs text-[#7A8595]">{art.category}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    path,
    navigate,
    darkMode,
    toggleDarkMode,
    user,
    settings,
    toasts,
    dismissToast,
    setSearchOpen,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'اسمبل آنلاین', href: '/builder' },
    { label: 'بررسی سازگاری', href: '/compatibility' },
    { label: 'پیشنهاد سیستم', href: '/system-recommendation' },
    { label: 'مقایسه قطعات', href: '/compare' },
    { label: 'مقالات و راهنما', href: '/articles' },
  ];

  const handleNav = (href: string) => {
    setMobileMenuOpen(false);
    navigate(href);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] dark:bg-[#0F141C] text-[#202938] dark:text-slate-100">
      {/* Top Bar following strict 3-zone single-row contract */}
      <header className="sticky top-0 z-40 border-b border-[#E4E9F1] dark:border-[#263142] bg-white/95 dark:bg-[#171E29]/95 backdrop-blur-sm no-print">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-[#202938] dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#277CEA] text-white flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </span>
            <span dir="ltr">{settings?.siteName || 'pccreate.ir'}</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="منوی اصلی" className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#3B3D40] dark:text-slate-300">
            {navItems.map((item) => {
              const active = path === item.href || (item.href !== '/' && path.startsWith(item.href));
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.href);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-[#277CEA] text-[#277CEA] font-semibold'
                      : 'border-transparent hover:text-[#277CEA]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Compact action area */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="جستجوی سایت"
              className="p-2.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] text-[#3B3D40] dark:text-slate-300 hover:border-[#277CEA] hover:text-[#277CEA] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              className="p-2.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] text-[#3B3D40] dark:text-slate-300 hover:border-[#277CEA] hover:text-[#277CEA] transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav(user ? '/profile' : '/login')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#277CEA] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d6ad1] transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5" />
              <span>{user ? user.name : 'ورود / ثبت‌نام'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="باز کردن منوی موبایل"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] text-[#3B3D40] dark:text-slate-300"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-4 py-4 space-y-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/');
              }}
              className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
            >
              خانه
            </a>
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.href);
                }}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[#F5F7FB] dark:hover:bg-[#1E293B]"
              >
                {item.label}
              </a>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E4E9F1] dark:border-[#263142]">
              <button
                type="button"
                onClick={() => handleNav('/power-calculator')}
                className="rounded-xl px-3 py-2 text-xs font-medium bg-[#F5F7FB] dark:bg-[#1E293B]"
              >
                محاسبه توان پاور
              </button>
              <button
                type="button"
                onClick={() => handleNav('/fps-calculator')}
                className="rounded-xl px-3 py-2 text-xs font-medium bg-[#F5F7FB] dark:bg-[#1E293B]"
              >
                تخمین FPS بازی‌ها
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleNav(user ? '/profile' : '/login')}
              className="w-full rounded-xl bg-[#277CEA] px-4 py-2.5 text-sm font-semibold text-white"
            >
              {user ? `حساب کاربری (${user.name})` : 'ورود / ثبت‌نام'}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Quiet, structured Footer */}
      <footer className="border-t border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] mt-16 no-print">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-1">
              <div className="inline-flex items-center gap-2 text-base font-extrabold text-[#202938] dark:text-white">
                <Cpu className="w-5 h-5 text-[#277CEA]" />
                <span dir="ltr">{settings?.siteName || 'pccreate.ir'}</span>
              </div>
              <p className="mt-3 text-xs leading-6 text-[#7A8595] dark:text-slate-400">
                پلتفرم تخصصی انتخاب آگاهانه قطعات، بررسی سازگاری فنی و اسمبل آنلاین کامپیوتر در ایران.
              </p>
              <div className="mt-4 flex items-center gap-3 text-xs text-[#7A8595] dark:text-slate-400">
                {settings?.telegramUrl && (
                  <a href={settings.telegramUrl} target="_blank" rel="noreferrer" className="hover:text-[#277CEA]">
                    تلگرام
                  </a>
                )}
                <span>·</span>
                {settings?.instagramUrl && (
                  <a href={settings.instagramUrl} target="_blank" rel="noreferrer" className="hover:text-[#277CEA]">
                    اینستاگرام
                  </a>
                )}
                <span>·</span>
                <button type="button" onClick={() => handleNav('/admin')} className="hover:text-[#277CEA]">
                  پنل مدیریت
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#202938] dark:text-slate-100 mb-3">ابزارهای تخصصی</h3>
              <ul className="space-y-2 text-xs text-[#7A8595] dark:text-slate-400">
                <li>
                  <button type="button" onClick={() => handleNav('/builder')} className="hover:text-[#277CEA]">
                    اسمبل آنلاین کامپیوتر
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('/compatibility')} className="hover:text-[#277CEA]">
                    بررسی سازگاری قطعات
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('/system-recommendation')} className="hover:text-[#277CEA]">
                    پیشنهاد سیستم براساس بودجه
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('/compare')} className="hover:text-[#277CEA]">
                    مقایسه قطعات
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#202938] dark:text-slate-100 mb-3">محاسبه و آموزش</h3>
              <ul className="space-y-2 text-xs text-[#7A8595] dark:text-slate-400">
                <li>
                  <button type="button" onClick={() => handleNav('/power-calculator')} className="hover:text-[#277CEA]">
                    محاسبه توان مصرفی پاور
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('/fps-calculator')} className="hover:text-[#277CEA]">
                    بررسی عملکرد بازی‌ها (FPS)
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('/articles')} className="hover:text-[#277CEA]">
                    راهنما و مقالات تخصصی
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#202938] dark:text-slate-100 mb-3">اطلاعات و ارتباط</h3>
              <ul className="space-y-2 text-xs text-[#7A8595] dark:text-slate-400">
                <li>
                  <button type="button" onClick={() => handleNav('/about')} className="hover:text-[#277CEA]">
                    درباره ما
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('/contact')} className="hover:text-[#277CEA]">
                    تماس با ما
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('/rules')} className="hover:text-[#277CEA]">
                    قوانین و شفافیت داده‌ها
                  </button>
                </li>
                <li className="pt-1 font-mono-tech text-[11px]">{settings?.contactEmail || 'support@pccreate.ir'}</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#E4E9F1] dark:border-[#263142] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7A8595] dark:text-slate-400">
            <p>© {new Date().getFullYear()} تمامی حقوق برای پلتفرم تخصصی pccreate.ir محفوظ است.</p>
            <p>قیمت‌های نمایشی جهت شبیه‌سازی اسمبل و آزمایش ابزارها درج شده‌اند.</p>
          </div>
        </div>
      </footer>

      <SearchModal />

      {/* Toast stack */}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm no-print" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="flex items-center gap-2.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-4 py-3 text-xs font-medium shadow-lg"
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-[#277CEA] shrink-0" />}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="بستن اعلان"
              className="text-[#7A8595] hover:text-[#202938]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
