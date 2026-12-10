import React, { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Layers,
  LayoutDashboard,
  Lock,
  Plus,
  Settings,
  Trash2,
  Upload,
  Users,
  Cpu,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type {
  Article,
  HardwarePart,
  PartCategory,
  RecommendedSystem,
  SavedBuild,
  SiteSettings,
  UserProfile,
} from '../types/hardware';
import { CATEGORY_LABELS, formatToman } from '../utils/persian';
import { Breadcrumb } from '../components/SharedUI';

type AdminTab = 'dashboard' | 'parts' | 'systems' | 'articles' | 'users' | 'settings';

export const AdminPage: React.FC = () => {
  const {
    adminToken,
    setAdminToken,
    apiFetch,
    parts,
    refreshParts,
    settings,
    refreshSettings,
    showToast,
  } = useApp();

  const [statusLoading, setStatusLoading] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthed, setIsAuthed] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState({
    partsCount: 0,
    usersCount: 0,
    buildsCount: 0,
    articlesCount: 0,
    toolsCount: 6,
  });
  const [logs, setLogs] = useState<Array<{ id: number; actor: string; action: string; created_at: string }>>([]);

  // Parts Management state
  const [newPart, setNewPart] = useState({
    name: '',
    brand: '',
    category: 'cpu' as PartCategory,
    priceToman: 10000000,
    availability: 'in_stock' as HardwarePart['availability'],
    imageUrl: '',
    description: '',
    specsJson: '{"socket":"LGA1700","cores":8,"tdpW":65}',
  });
  const [editingPartId, setEditingPartId] = useState<number | null>(null);
  const [csvInput, setCsvInput] = useState('');
  const [showCsvModal, setShowCsvModal] = useState(false);

  // Recommended systems state
  const [adminSystems, setAdminSystems] = useState<RecommendedSystem[]>([]);
  const [newSys, setNewSys] = useState({
    title: '',
    usageLabel: 'گیمینگ حرفه‌ای',
    usageType: 'gaming',
    targetBudgetToman: 70000000,
    description: '',
    cpuId: '',
    mbId: '',
    gpuId: '',
    ramId: '',
    psuId: '',
  });

  // Articles state
  const [adminArticles, setAdminArticles] = useState<Article[]>([]);
  const [newArt, setNewArt] = useState({
    title: '',
    slug: '',
    category: 'راهنمای خرید',
    excerpt: '',
    contentHtml: '<p>متن مقاله تخصصی...</p>',
    seoTitle: '',
    seoDescription: '',
  });

  // Users state
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminBuilds, setAdminBuilds] = useState<SavedBuild[]>([]);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);

  useEffect(() => {
    fetch('/api/admin/status', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        setNeedsBootstrap(Boolean(data.needsBootstrap));
        if (data.isAuthenticated) {
          void loadAdminData();
        }
      })
      .finally(() => setStatusLoading(false));
  }, []);

  const loadAdminData = async () => {
    const dashRes = await apiFetch('/api/admin/dashboard', { useAdminToken: true });
    if (!dashRes.ok) {
      setIsAuthed(false);
      return;
    }
    setIsAuthed(true);
    const dash = await dashRes.json();
    setStats(dash.stats);
    setLogs(dash.logs || []);

    const [sysRes, artRes, usrRes] = await Promise.all([
      apiFetch('/api/admin/recommended-systems', { useAdminToken: true }),
      apiFetch('/api/admin/articles', { useAdminToken: true }),
      apiFetch('/api/admin/users', { useAdminToken: true }),
    ]);
    if (sysRes.ok) setAdminSystems((await sysRes.json()).systems || []);
    if (artRes.ok) setAdminArticles((await artRes.json()).articles || []);
    if (usrRes.ok) {
      const u = await usrRes.json();
      setAdminUsers(u.users || []);
      setAdminBuilds(u.builds || []);
    }
    if (settings) setSettingsDraft(settings);
  };

  useEffect(() => {
    if (adminToken) {
      void loadAdminData();
    }
  }, [adminToken]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = needsBootstrap ? '/api/admin/bootstrap' : '/api/admin/login';
    const res = await apiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'خطا در احراز هویت مدیریت');
      return;
    }
    setNeedsBootstrap(false);
    setAdminToken(data.token);
    setPasscode('');
    showToast('ورود به پنل مدیریت با موفقیت انجام شد.', 'success');
  };

  const handleUploadImage = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? '');
      const res = await apiFetch('/api/admin/upload-image', {
        method: 'POST',
        useAdminToken: true,
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'خطا در آپلود تصویر', 'error');
        return;
      }
      setNewPart((prev) => ({ ...prev, imageUrl: data.url }));
      showToast('تصویر با موفقیت آپلود شد.', 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleSavePart = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedSpecs = {};
    try {
      parsedSpecs = JSON.parse(newPart.specsJson || '{}');
    } catch {
      showToast('فرمت JSON مشخصات فنی نامعتبر است.', 'error');
      return;
    }
    const payload = {
      name: newPart.name,
      brand: newPart.brand,
      category: newPart.category,
      priceToman: Number(newPart.priceToman),
      availability: newPart.availability,
      imageUrl: newPart.imageUrl,
      description: newPart.description,
      specs: parsedSpecs,
    };
    const url = editingPartId ? `/api/admin/parts/${editingPartId}` : '/api/admin/parts';
    const method = editingPartId ? 'PUT' : 'POST';
    const res = await apiFetch(url, {
      method,
      useAdminToken: true,
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const d = await res.json();
      showToast(d.error || 'خطا در ثبت قطعه', 'error');
      return;
    }
    showToast(editingPartId ? 'قطعه ویرایش شد.' : 'قطعه جدید اضافه شد.', 'success');
    setEditingPartId(null);
    setNewPart({
      name: '',
      brand: '',
      category: 'cpu',
      priceToman: 10000000,
      availability: 'in_stock',
      imageUrl: '',
      description: '',
      specsJson: '{"socket":"LGA1700","cores":8,"tdpW":65}',
    });
    await refreshParts();
    await loadAdminData();
  };

  const handleImportCsv = async () => {
    const res = await apiFetch('/api/admin/parts/import/csv', {
      method: 'POST',
      useAdminToken: true,
      body: JSON.stringify({ csvText: csvInput }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'خطا در واردکردن CSV', 'error');
      return;
    }
    showToast(`${data.imported} قطعه با موفقیت وارد شد.`, 'success');
    setShowCsvModal(false);
    setCsvInput('');
    await refreshParts();
    await loadAdminData();
  };

  if (statusLoading) {
    return <div className="max-w-md mx-auto py-16 text-center text-sm text-[#7A8595]">در حال بررسی وضعیت مدیریت...</div>;
  }

  if (!isAuthed) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-7">
          <div className="w-11 h-11 rounded-xl bg-[#F5F7FB] dark:bg-[#1E293B] text-[#277CEA] flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-extrabold text-[#202938] dark:text-white">
            {needsBootstrap ? 'راه‌اندازی اولیه گذرواژه مدیریت' : 'ورود به پنل مدیریت pccreate.ir'}
          </h1>
          <p className="mt-1.5 text-xs leading-6 text-[#7A8595]">
            {needsBootstrap
              ? 'هنوز گذرواژه مدیریتی در سرور تنظیم نشده است. یک گذرواژه امن (حداقل ۶ کاراکتر) انتخاب کنید تا پنل مدیریت قفل و فعال شود.'
              : 'برای دسترسی به مدیریت قطعات، مقالات، کاربران و تنظیمات، گذرواژه مدیریت را وارد کنید.'}
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="mt-5 space-y-4">
            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-semibold mb-1.5">
                {needsBootstrap ? 'تعریف گذرواژه مدیر' : 'گذرواژه مدیر'}
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3.5 py-2.5 text-sm text-left"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#277CEA] py-3 text-sm font-semibold text-white hover:bg-[#1d6ad1]"
            >
              {needsBootstrap ? 'ثبت گذرواژه و ورود به پنل' : 'ورود به پنل مدیریت'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'پنل مدیریت اختصاصی' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-extrabold text-[#202938] dark:text-white">پنل مدیریت pccreate.ir</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await apiFetch('/api/admin/backup', { useAdminToken: true });
              if (!res.ok) return;
              const blob = await res.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'pccreate-backup.json';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] px-3.5 py-2 text-xs font-semibold hover:border-[#277CEA]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دریافت Backup دیتابیس</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#171E29] border border-[#E4E9F1] dark:border-[#263142] mb-6">
        {[
          { id: 'dashboard', label: 'داشبورد', icon: <LayoutDashboard className="w-4 h-4" /> },
          { id: 'parts', label: 'مدیریت قطعات', icon: <Cpu className="w-4 h-4" /> },
          { id: 'systems', label: 'سیستم‌های پیشنهادی', icon: <Layers className="w-4 h-4" /> },
          { id: 'articles', label: 'مدیریت مقالات', icon: <FileText className="w-4 h-4" /> },
          { id: 'users', label: 'کاربران و سیستم‌ها', icon: <Users className="w-4 h-4" /> },
          { id: 'settings', label: 'تنظیمات سایت', icon: <Settings className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as AdminTab)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === item.id ? 'bg-[#277CEA] text-white' : 'text-[#7A8595] hover:text-[#202938]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* TAB: DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'تعداد قطعات', val: stats.partsCount },
              { label: 'تعداد کاربران', val: stats.usersCount },
              { label: 'سیستم‌های ذخیره‌شده', val: stats.buildsCount },
              { label: 'تعداد مقاله‌ها', val: stats.articlesCount },
              { label: 'ابزارهای فعال', val: stats.toolsCount },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-5"
              >
                <div className="text-xs text-[#7A8595]">{k.label}</div>
                <div className="mt-2 text-2xl font-extrabold tabular-nums text-[#277CEA]">
                  {k.val.toLocaleString('fa-IR')}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              آخرین فعالیت‌های سیستم
            </h2>
            <ul className="divide-y divide-[#E4E9F1] dark:divide-[#263142] mt-2">
              {logs.map((l) => (
                <li key={l.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-[#202938] dark:text-white">{l.actor}</span>
                    <span className="mx-2 text-[#7A8595]">—</span>
                    <span>{l.action}</span>
                  </div>
                  <span className="text-[#7A8595] font-mono-tech">
                    {new Date(l.created_at).toLocaleString('fa-IR')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB: PARTS */}
      {tab === 'parts' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E9F1] dark:border-[#263142]">
              <h2 className="text-base font-bold">
                {editingPartId ? 'ویرایش قطعه' : 'افزودن قطعه جدید'}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCsvModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] px-3 py-2 text-xs font-semibold hover:border-[#277CEA]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>واردکردن CSV</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch('/api/admin/parts/export/csv', { useAdminToken: true });
                    if (!res.ok) return;
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'pccreate-parts.csv';
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E9F1] dark:border-[#263142] px-3 py-2 text-xs font-semibold hover:border-[#277CEA]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>خروجی CSV</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSavePart} className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold mb-1">نام قطعه</label>
                <input
                  type="text"
                  required
                  value={newPart.name}
                  onChange={(e) => setNewPart({ ...newPart, name: e.target.value })}
                  placeholder="مثلاً AMD Ryzen 7 9700X"
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">برند</label>
                <input
                  type="text"
                  required
                  value={newPart.brand}
                  onChange={(e) => setNewPart({ ...newPart, brand: e.target.value })}
                  placeholder="مثلاً AMD"
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">دسته‌بندی</label>
                <select
                  value={newPart.category}
                  onChange={(e) => setNewPart({ ...newPart, category: e.target.value as PartCategory })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">قیمت (تومان)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={newPart.priceToman}
                  onChange={(e) => setNewPart({ ...newPart, priceToman: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs font-mono-tech"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">وضعیت موجودی</label>
                <select
                  value={newPart.availability}
                  onChange={(e) => setNewPart({ ...newPart, availability: e.target.value as any })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                >
                  <option value="in_stock">موجود</option>
                  <option value="limited">موجودی محدود</option>
                  <option value="out_of_stock">ناموجود</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">آپلود تصویر (یا آدرس URL)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newPart.imageUrl}
                    onChange={(e) => setNewPart({ ...newPart, imageUrl: e.target.value })}
                    placeholder="/uploads/..."
                    className="flex-1 rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs font-mono-tech"
                  />
                  <label className="cursor-pointer rounded-xl border border-[#E4E9F1] dark:border-[#263142] px-3 py-2 text-xs font-semibold hover:border-[#277CEA]">
                    فایل
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadImage(f);
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">مشخصات فنی (JSON)</label>
                <input
                  type="text"
                  value={newPart.specsJson}
                  onChange={(e) => setNewPart({ ...newPart, specsJson: e.target.value })}
                  dir="ltr"
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs font-mono-tech text-left"
                />
              </div>
              <div className="sm:col-span-3 flex items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#277CEA] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1d6ad1]"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingPartId ? 'ذخیره ویرایش قطعه' : 'افزودن قطعه به دیتابیس'}</span>
                </button>
                {editingPartId && (
                  <button
                    type="button"
                    onClick={() => setEditingPartId(null)}
                    className="rounded-xl border border-[#E4E9F1] px-4 py-2.5 text-xs"
                  >
                    انصراف
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Parts Table */}
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-[#F5F7FB] dark:bg-[#0F141C] text-[#7A8595]">
                  <tr>
                    <th className="p-3.5">نام قطعه</th>
                    <th className="p-3.5">دسته</th>
                    <th className="p-3.5">برند</th>
                    <th className="p-3.5">قیمت</th>
                    <th className="p-3.5">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E9F1] dark:divide-[#263142]">
                  {parts.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5 font-semibold">{p.name}</td>
                      <td className="p-3.5 text-[#7A8595]">{CATEGORY_LABELS[p.category]}</td>
                      <td className="p-3.5">{p.brand}</td>
                      <td className="p-3.5 tabular-nums font-bold text-[#277CEA]">{formatToman(p.priceToman)}</td>
                      <td className="p-3.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPartId(p.id);
                            setNewPart({
                              name: p.name,
                              brand: p.brand,
                              category: p.category,
                              priceToman: p.priceToman,
                              availability: p.availability,
                              imageUrl: p.imageUrl,
                              description: p.description,
                              specsJson: JSON.stringify(p.specs),
                            });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-[#277CEA] hover:underline"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/parts/${p.id}`, { method: 'DELETE', useAdminToken: true });
                            await refreshParts();
                            await loadAdminData();
                            showToast('قطعه حذف شد.', 'info');
                          }}
                          className="text-rose-600 hover:underline"
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: RECOMMENDED SYSTEMS */}
      {tab === 'systems' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              تعریف سیستم پیشنهادی جدید
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const partIds: Record<string, number> = {};
                if (newSys.cpuId) partIds.cpu = Number(newSys.cpuId);
                if (newSys.mbId) partIds.motherboard = Number(newSys.mbId);
                if (newSys.gpuId) partIds.gpu = Number(newSys.gpuId);
                if (newSys.ramId) partIds.ram = Number(newSys.ramId);
                if (newSys.psuId) partIds.psu = Number(newSys.psuId);
                const res = await apiFetch('/api/admin/recommended-systems', {
                  method: 'POST',
                  useAdminToken: true,
                  body: JSON.stringify({ ...newSys, partIds }),
                });
                if (res.ok) {
                  showToast('سیستم پیشنهادی اضافه شد.', 'success');
                  setNewSys({ ...newSys, title: '', description: '' });
                  await loadAdminData();
                }
              }}
              className="mt-4 grid gap-4 sm:grid-cols-3"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">عنوان سیستم</label>
                <input
                  type="text"
                  required
                  value={newSys.title}
                  onChange={(e) => setNewSys({ ...newSys, title: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">برچسب کاربری</label>
                <input
                  type="text"
                  required
                  value={newSys.usageLabel}
                  onChange={(e) => setNewSys({ ...newSys, usageLabel: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">بودجه هدف (تومان)</label>
                <input
                  type="number"
                  value={newSys.targetBudgetToman}
                  onChange={(e) => setNewSys({ ...newSys, targetBudgetToman: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs font-mono-tech"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">پردازنده</label>
                <select
                  value={newSys.cpuId}
                  onChange={(e) => setNewSys({ ...newSys, cpuId: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                >
                  <option value="">انتخاب...</option>
                  {parts.filter((p) => p.category === 'cpu').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">مادربرد</label>
                <select
                  value={newSys.mbId}
                  onChange={(e) => setNewSys({ ...newSys, mbId: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                >
                  <option value="">انتخاب...</option>
                  {parts.filter((p) => p.category === 'motherboard').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">کارت گرافیک</label>
                <select
                  value={newSys.gpuId}
                  onChange={(e) => setNewSys({ ...newSys, gpuId: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                >
                  <option value="">انتخاب...</option>
                  {parts.filter((p) => p.category === 'gpu').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">توضیح مختصر</label>
                <input
                  type="text"
                  value={newSys.description}
                  onChange={(e) => setNewSys({ ...newSys, description: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <button type="submit" className="rounded-xl bg-[#277CEA] px-5 py-2.5 text-xs font-semibold text-white">
                  ثبت و انتشار سیستم پیشنهادی
                </button>
              </div>
            </form>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {adminSystems.map((s) => (
              <div key={s.id} className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">{s.title}</div>
                  <div className="text-xs text-[#7A8595]">{s.usageLabel}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/recommended-systems/${s.id}`, { method: 'DELETE', useAdminToken: true });
                    await loadAdminData();
                  }}
                  aria-label={`حذف ${s.title}`}
                  className="p-1.5 text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ARTICLES */}
      {tab === 'articles' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              انتشار مقاله جدید
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await apiFetch('/api/admin/articles', {
                  method: 'POST',
                  useAdminToken: true,
                  body: JSON.stringify(newArt),
                });
                if (res.ok) {
                  showToast('مقاله منتشر شد.', 'success');
                  setNewArt({
                    title: '',
                    slug: '',
                    category: 'راهنمای خرید',
                    excerpt: '',
                    contentHtml: '<p>متن مقاله...</p>',
                    seoTitle: '',
                    seoDescription: '',
                  });
                  await loadAdminData();
                }
              }}
              className="mt-4 grid gap-4 sm:grid-cols-2"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">عنوان مقاله</label>
                <input
                  type="text"
                  required
                  value={newArt.title}
                  onChange={(e) => setNewArt({ ...newArt, title: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Slug (فارسی یا انگلیسی)</label>
                <input
                  type="text"
                  value={newArt.slug}
                  onChange={(e) => setNewArt({ ...newArt, slug: e.target.value })}
                  placeholder="مثلاً best-ssd-2026"
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">دسته‌بندی</label>
                <input
                  type="text"
                  value={newArt.category}
                  onChange={(e) => setNewArt({ ...newArt, category: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">عنوان SEO</label>
                <input
                  type="text"
                  value={newArt.seoTitle}
                  onChange={(e) => setNewArt({ ...newArt, seoTitle: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">خلاصه / Meta Description</label>
                <input
                  type="text"
                  required
                  value={newArt.excerpt}
                  onChange={(e) => setNewArt({ ...newArt, excerpt: e.target.value, seoDescription: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">محتوای HTML مقاله</label>
                <textarea
                  rows={4}
                  value={newArt.contentHtml}
                  onChange={(e) => setNewArt({ ...newArt, contentHtml: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2 text-xs font-mono-tech"
                />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="rounded-xl bg-[#277CEA] px-5 py-2.5 text-xs font-semibold text-white">
                  انتشار مقاله
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-2.5">
            {adminArticles.map((a) => (
              <div key={a.id} className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-4 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-sm">{a.title}</div>
                  <div className="text-[#7A8595] mt-1">{a.category} · /articles/{a.slug}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/articles/${a.id}`, { method: 'DELETE', useAdminToken: true });
                    await loadAdminData();
                  }}
                  className="text-rose-600 hover:underline"
                >
                  حذف
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === 'users' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              کاربران ثبت‌نام‌شده
            </h2>
            {adminUsers.length === 0 ? (
              <p className="py-6 text-xs text-[#7A8595]">هنوز کاربری ثبت‌نام نکرده است.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {adminUsers.map((u) => (
                  <div key={u.id} className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold">{u.name}</div>
                      <div className="text-[#7A8595] font-mono-tech">{u.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/users/${u.id}/block`, {
                          method: 'PATCH',
                          useAdminToken: true,
                          body: JSON.stringify({ isBlocked: !u.isBlocked }),
                        });
                        await loadAdminData();
                      }}
                      className={`px-3 py-1.5 rounded-lg font-semibold ${
                        u.isBlocked ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.isBlocked ? 'رفع مسدودیت' : 'مسدودسازی'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
              سیستم‌های ذخیره‌شده اخیر
            </h2>
            {adminBuilds.length === 0 ? (
              <p className="py-6 text-xs text-[#7A8595]">سیستمی ذخیره نشده است.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {adminBuilds.map((b) => (
                  <div key={b.id} className="rounded-xl border border-[#E4E9F1] dark:border-[#263142] p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold">{b.title}</div>
                      <div className="text-[#7A8595] font-mono-tech">کد: {b.shareCode} · {b.compatibilityStatus}</div>
                    </div>
                    <span className="font-bold tabular-nums text-[#277CEA]">{formatToman(b.totalPrice)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SETTINGS */}
      {tab === 'settings' && settingsDraft && (
        <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 max-w-2xl">
          <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
            تنظیمات عمومی، سئو و ابزارها
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await apiFetch('/api/admin/settings', {
                method: 'PUT',
                useAdminToken: true,
                body: JSON.stringify(settingsDraft),
              });
              if (res.ok) {
                await refreshSettings();
                showToast('تنظیمات با موفقیت ذخیره شد.', 'success');
              }
            }}
            className="mt-4 space-y-4 text-xs"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-semibold mb-1">نام سایت</label>
                <input
                  type="text"
                  value={settingsDraft.siteName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, siteName: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ایمیل تماس</label>
                <input
                  type="email"
                  value={settingsDraft.contactEmail}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })}
                  className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">عنوان SEO صفحه اصلی</label>
              <input
                type="text"
                value={settingsDraft.seoTitle}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, seoTitle: e.target.value })}
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">توضیحات SEO</label>
              <textarea
                rows={2}
                value={settingsDraft.seoDescription}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, seoDescription: e.target.value })}
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2"
              />
            </div>
            <button type="submit" className="rounded-xl bg-[#277CEA] px-5 py-2.5 font-semibold text-white">
              ذخیره تنظیمات
            </button>
          </form>
        </div>
      )}

      {/* CSV Import Modal */}
      {showCsvModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setShowCsvModal(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold mb-2">واردکردن قطعات از CSV</h3>
            <p className="text-xs text-[#7A8595] mb-3">
              ستون‌های استاندارد: <code className="font-mono-tech">name,brand,category,price_toman,availability,specs_json,description</code>
            </p>
            <textarea
              rows={7}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              dir="ltr"
              placeholder={'name,brand,category,price_toman,availability,specs_json,description\n"AMD Ryzen 5 9600X","AMD","cpu",16500000,"in_stock","{\\"socket\\":\\"AM5\\",\\"cores\\":6,\\"tdpW\\":65}","Zen 5 CPU"'}
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] p-3 text-xs font-mono-tech text-left"
            />
            <div className="mt-4 flex items-center justify-end gap-2">
              <button type="button" onClick={() => setShowCsvModal(false)} className="px-4 py-2 text-xs">
                بستن
              </button>
              <button
                type="button"
                onClick={handleImportCsv}
                className="rounded-xl bg-[#277CEA] px-4 py-2 text-xs font-semibold text-white"
              >
                ثبت قطعات CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
