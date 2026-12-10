import React, { useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Cpu,
  HardDrive,
  HelpCircle,
  Keyboard,
  Monitor,
  Mouse,
  Server,
  ShieldAlert,
  Wind,
  Zap,
} from 'lucide-react';
import type { CompatibilityStatus, HardwarePart, PartCategory } from '../types/hardware';
import { useApp } from '../context/AppContext';

export const CategoryIcon: React.FC<{ category: PartCategory; className?: string }> = ({
  category,
  className = 'w-5 h-5',
}) => {
  switch (category) {
    case 'cpu':
      return <Cpu className={className} />;
    case 'motherboard':
      return <Server className={className} />;
    case 'gpu':
      return <Monitor className={className} />;
    case 'ram':
      return <Box className={className} />;
    case 'ssd':
    case 'hdd':
      return <HardDrive className={className} />;
    case 'psu':
      return <Zap className={className} />;
    case 'case':
      return <Box className={className} />;
    case 'cooler':
      return <Wind className={className} />;
    case 'monitor':
      return <Monitor className={className} />;
    case 'keyboard':
      return <Keyboard className={className} />;
    case 'mouse':
      return <Mouse className={className} />;
  }
};

export const PartImage: React.FC<{
  src?: string;
  alt: string;
  category: PartCategory;
  className?: string;
}> = ({ src, alt, category, className = 'w-14 h-14' }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-xl bg-[#F5F7FB] text-[#277CEA] border border-[#E4E9F1] dark:bg-[#1E293B] dark:border-[#263142] dark:text-[#60A5FA] shrink-0`}
        aria-hidden="true"
      >
        <CategoryIcon category={category} className="w-6 h-6" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} rounded-xl object-cover border border-[#E4E9F1] dark:border-[#263142] bg-white shrink-0`}
    />
  );
};

export const CompatibilityStatusText: React.FC<{ status: CompatibilityStatus }> = ({ status }) => {
  if (status === 'سازگار') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>سازگار</span>
      </span>
    );
  }
  if (status === 'ناسازگار') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 dark:text-rose-400">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>ناسازگار</span>
      </span>
    );
  }
  if (status === 'نیازمند بررسی') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>نیازمند بررسی</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7A8595] dark:text-slate-400">
      <HelpCircle className="w-4 h-4 shrink-0" />
      <span>اطلاعات ناکافی</span>
    </span>
  );
};

export const Breadcrumb: React.FC<{ items: Array<{ label: string; to?: string }> }> = ({ items }) => {
  const { navigate } = useApp();
  return (
    <nav aria-label="مسیر صفحه" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#7A8595] dark:text-slate-400">
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <span aria-hidden="true">/</span>}
          {item.to ? (
            <button
              type="button"
              onClick={() => navigate(item.to!)}
              className="hover:text-[#277CEA] transition-colors whitespace-nowrap"
            >
              {item.label}
            </button>
          ) : (
            <span className="text-[#202938] dark:text-slate-200 font-medium">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};

export function formatQuickSpecs(part: HardwarePart): string {
  const s = part.specs;
  switch (part.category) {
    case 'cpu':
      return [s.socket, s.cores ? `${s.cores} هسته` : '', s.tdpW ? `${s.tdpW}W` : '']
        .filter(Boolean)
        .join(' · ');
    case 'motherboard':
      return [s.socket, s.chipset, s.formFactor, s.ramType].filter(Boolean).join(' · ');
    case 'gpu':
      return [
        s.vramGb ? `${s.vramGb}GB ${s.vramType ?? ''}` : '',
        s.lengthMm ? `${s.lengthMm}mm` : '',
        s.tdpW ? `${s.tdpW}W` : '',
      ]
        .filter(Boolean)
        .join(' · ');
    case 'ram':
      return [
        s.ramType,
        s.capacityGb ? `${s.capacityGb}GB` : '',
        s.speedMhz ? `${s.speedMhz}MHz` : '',
      ]
        .filter(Boolean)
        .join(' · ');
    case 'ssd':
    case 'hdd':
      return [
        s.capacityGb ? (s.capacityGb >= 1000 ? `${s.capacityGb / 1000}TB` : `${s.capacityGb}GB`) : '',
        s.interface,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'psu':
      return [s.wattage ? `${s.wattage}W` : '', s.efficiency, s.modular].filter(Boolean).join(' · ');
    case 'case':
      return [
        s.supportedFormFactors?.join('/'),
        s.maxGpuLengthMm ? `گرافیک تا ${s.maxGpuLengthMm}mm` : '',
      ]
        .filter(Boolean)
        .join(' · ');
    case 'cooler':
      return [
        s.coolerType === 'AIO' ? `واترکولر ${s.radiatorMm ?? ''}mm` : `بادی ${s.heightMm ?? ''}mm`,
        s.maxTdpW ? `تا ${s.maxTdpW}W` : '',
      ]
        .filter(Boolean)
        .join(' · ');
    case 'monitor':
      return [s.sizeInch ? `${s.sizeInch}"` : '', s.resolution, s.refreshRateHz ? `${s.refreshRateHz}Hz` : '']
        .filter(Boolean)
        .join(' · ');
    case 'keyboard':
      return [s.switchType, s.wireless ? 'بی‌سیم' : 'باسیم'].filter(Boolean).join(' · ');
    case 'mouse':
      return [s.dpi ? `${s.dpi} DPI` : '', s.weightG ? `${s.weightG}g` : ''].filter(Boolean).join(' · ');
  }
}

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-10 text-center">
    <h3 className="text-base font-bold text-[#202938] dark:text-slate-100">{title}</h3>
    <p className="mt-2 text-sm text-[#7A8595] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#277CEA] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1d6ad1] transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const LoadingGrid: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="در حال بارگذاری">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="h-36 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-5 animate-pulse"
      >
        <div className="h-4 w-2/3 rounded bg-[#E4E9F1] dark:bg-[#263142]" />
        <div className="mt-3 h-3 w-1/2 rounded bg-[#F5F7FB] dark:bg-[#1E293B]" />
        <div className="mt-6 h-8 w-1/3 rounded bg-[#F5F7FB] dark:bg-[#1E293B]" />
      </div>
    ))}
  </div>
);
