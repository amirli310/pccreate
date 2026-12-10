import React, { useEffect, useState } from 'react';
import { LogOut, Trash2, Heart, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { HardwarePart, PartCategory, SavedBuild } from '../types/hardware';
import { CATEGORY_LABELS, formatToman } from '../utils/persian';
import { Breadcrumb, CompatibilityStatusText, EmptyState, PartImage } from '../components/SharedUI';

export const LoginPage: React.FC = () => {
  const { navigate, apiFetch, setUser, setAuthToken, showToast } = useApp();
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetMessage, setResetMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');
    setLoading(true);
    try {
      if (mode === 'reset') {
        const res = await apiFetch('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'خطا در درخواست بازیابی');
          return;
        }
        setResetMessage(data.message);
        return;
      }

      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ورود ناموفق بود.');
        return;
      }
      setAuthToken(data.token);
      setUser(data.user);
      showToast(`خوش آمدید ${data.user.name}!`, 'success');
      navigate('/profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-7">
        <h1 className="text-xl font-extrabold text-[#202938] dark:text-white">
          {mode === 'login' ? 'ورود به حساب کاربری' : 'بازیابی رمز عبور'}
        </h1>
        <p className="mt-1.5 text-xs text-[#7A8595]">
          {mode === 'login'
            ? 'برای مشاهده سیستم‌های ذخیره‌شده و قطعات مورد علاقه وارد شوید.'
            : 'ایمیل حساب خود را وارد کنید.'}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
        {resetMessage && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            {resetMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold mb-1.5">
              ایمیل
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3.5 py-2.5 text-sm text-left focus:outline-none focus:border-[#277CEA]"
            />
          </div>

          {mode === 'login' && (
            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold mb-1.5">
                رمز عبور
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3.5 py-2.5 text-sm text-left focus:outline-none focus:border-[#277CEA]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#277CEA] py-3 text-sm font-semibold text-white hover:bg-[#1d6ad1] disabled:opacity-50"
          >
            {loading ? 'لطفاً صبر کنید...' : mode === 'login' ? 'ورود' : 'ارسال درخواست بازیابی'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E4E9F1] dark:border-[#263142] flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'reset' : 'login')}
            className="text-[#7A8595] hover:text-[#277CEA]"
          >
            {mode === 'login' ? 'فراموشی رمز عبور؟' : 'بازگشت به ورود'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="font-semibold text-[#277CEA] hover:underline"
          >
            ساخت حساب جدید
          </button>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { navigate, apiFetch, setUser, setAuthToken, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'خطا در ثبت‌نام');
        return;
      }
      setAuthToken(data.token);
      setUser(data.user);
      showToast('ثبت‌نام با موفقیت انجام شد.', 'success');
      navigate('/profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-7">
        <h1 className="text-xl font-extrabold text-[#202938] dark:text-white">ثبت‌نام در pccreate.ir</h1>
        <p className="mt-1.5 text-xs text-[#7A8595]">
          حساب کاربری خود را ایجاد کنید تا سیستم‌های اسمبل‌شده را برای همیشه ذخیره کنید.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold mb-1.5">
              نام و نام خانوادگی
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#277CEA]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold mb-1.5">
              ایمیل
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3.5 py-2.5 text-sm text-left focus:outline-none focus:border-[#277CEA]"
            />
          </div>

          <div>
            <label htmlFor="reg-pass" className="block text-xs font-semibold mb-1.5">
              رمز عبور (حداقل ۶ کاراکتر)
            </label>
            <input
              id="reg-pass"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3.5 py-2.5 text-sm text-left focus:outline-none focus:border-[#277CEA]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#277CEA] py-3 text-sm font-semibold text-white hover:bg-[#1d6ad1] disabled:opacity-50"
          >
            {loading ? 'در حال ثبت‌نام...' : 'ایجاد حساب کاربری'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#E4E9F1] dark:border-[#263142] text-center text-xs">
          قبلاً ثبت‌نام کرده‌اید؟{' '}
          <button type="button" onClick={() => navigate('/login')} className="font-semibold text-[#277CEA] hover:underline">
            وارد شوید
          </button>
        </div>
      </div>
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const { user, setUser, navigate, apiFetch, parts, loadSystemToBuilder, logout, showToast } = useApp();
  const [builds, setBuilds] = useState<SavedBuild[]>([]);
  const [favorites, setFavorites] = useState<HardwarePart[]>([]);
  const [editName, setEditName] = useState(user?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setEditName(user.name);
    apiFetch('/api/profile/data')
      .then((r) => (r.ok ? r.json() : { builds: [], favorites: [] }))
      .then((data) => {
        setBuilds(data.builds || []);
        setFavorites(data.favorites || []);
      })
      .finally(() => setLoading(false));
  }, [user, apiFetch]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <EmptyState
          title="برای مشاهده پروفایل وارد شوید"
          description="سیستم‌های ذخیره‌شده و قطعات مورد علاقه شما در حساب کاربری نگهداری می‌شوند."
          actionLabel="ورود به حساب"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        name: editName,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'خطا در بروزرسانی پروفایل', 'error');
      return;
    }
    setUser(data.user);
    setCurrentPassword('');
    setNewPassword('');
    showToast('اطلاعات پروفایل بروزرسانی شد.', 'success');
  };

  const handleDeleteBuild = async (id: number) => {
    const res = await apiFetch(`/api/profile/builds/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setBuilds((prev) => prev.filter((b) => b.id !== id));
      showToast('سیستم حذف شد.', 'info');
    }
  };

  const handleOpenBuild = (build: SavedBuild) => {
    const map = new Map(parts.map((p) => [p.id, p]));
    const selection: Partial<Record<PartCategory, HardwarePart | null>> = {};
    for (const [k, id] of Object.entries(build.partIds)) {
      if (typeof id === 'number') selection[k as PartCategory] = map.get(id) ?? null;
    }
    loadSystemToBuilder(selection);
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پروفایل کاربری' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-[#202938] dark:text-white">{user.name}</h1>
          <p className="text-xs text-[#7A8595] font-mono-tech mt-1">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-4 py-2 text-xs font-semibold text-rose-600 hover:border-rose-300"
        >
          <LogOut className="w-4 h-4" />
          <span>خروج از حساب</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
          <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
            ویرایش اطلاعات حساب
          </h2>
          <form onSubmit={handleUpdateProfile} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold mb-1">نام</label>
              <input
                id="prof-name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="prof-cur-pass" className="block text-xs font-semibold mb-1">
                رمز عبور فعلی (فقط برای تغییر رمز)
              </label>
              <input
                id="prof-cur-pass"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs text-left"
              />
            </div>
            <div>
              <label htmlFor="prof-new-pass" className="block text-xs font-semibold mb-1">
                رمز عبور جدید (اختیاری)
              </label>
              <input
                id="prof-new-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs text-left"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#277CEA] py-2.5 text-xs font-semibold text-white hover:bg-[#1d6ad1]"
            >
              ذخیره تغییرات
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-6">
          {/* Saved Builds */}
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              <div className="flex items-center gap-2 text-base font-bold">
                <Layers className="w-4 h-4 text-[#277CEA]" />
                <span>سیستم‌های اسمبل‌شده من</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/builder')}
                className="text-xs font-semibold text-[#277CEA] hover:underline"
              >
                ساخت سیستم جدید
              </button>
            </div>

            {loading ? (
              <div className="py-6 text-xs text-[#7A8595]">در حال بارگذاری...</div>
            ) : builds.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#7A8595]">
                هنوز سیستمی را در حساب خود ذخیره نکرده‌اید.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {builds.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold">{b.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#7A8595]">
                        <span className="tabular-nums font-semibold text-[#277CEA]">{formatToman(b.totalPrice)}</span>
                        <span>·</span>
                        <CompatibilityStatusText status={b.compatibilityStatus} />
                        <span>·</span>
                        <span>{new Date(b.createdAt).toLocaleDateString('fa-IR')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenBuild(b)}
                        className="rounded-lg bg-[#277CEA] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        باز کردن در اسمبلر
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBuild(b.id)}
                        aria-label={`حذف ${b.title}`}
                        className="p-1.5 rounded-lg border border-[#E4E9F1] dark:border-[#263142] text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Favorites */}
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <div className="flex items-center gap-2 text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              <Heart className="w-4 h-4 text-rose-600" />
              <span>قطعات مورد علاقه</span>
            </div>

            {favorites.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#7A8595]">
                هیچ قطعه‌ای به لیست علاقه‌مندی‌ها اضافه نشده است.
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {favorites.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PartImage src={p.imageUrl} alt={p.name} category={p.category} className="w-10 h-10" />
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#7A8595]">{CATEGORY_LABELS[p.category]}</div>
                        <div className="text-xs font-bold truncate">{p.name}</div>
                        <div className="text-xs font-semibold text-[#277CEA] tabular-nums">{formatToman(p.priceToman)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/profile/favorites/${p.id}`, { method: 'POST' });
                        setFavorites((prev) => prev.filter((item) => item.id !== p.id));
                      }}
                      aria-label={`حذف ${p.name} از علاقه‌مندی`}
                      className="p-1.5 text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
