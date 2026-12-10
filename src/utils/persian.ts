import type { PartCategory, UsageType } from '../types/hardware';

export function normalizePersian(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/\u200c/g, ' ')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s+/g, ' ');
}

export function formatToman(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'نامشخص';
  return `${Math.round(amount).toLocaleString('fa-IR')} تومان`;
}

export function formatNumberFa(num: number): string {
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString('fa-IR');
}

export const CATEGORY_LABELS: Record<PartCategory, string> = {
  cpu: 'پردازنده (CPU)',
  motherboard: 'مادربرد',
  gpu: 'کارت گرافیک (GPU)',
  ram: 'حافظه رم (RAM)',
  ssd: 'حافظه SSD',
  hdd: 'حافظه HDD',
  psu: 'پاور (PSU)',
  case: 'کیس',
  cooler: 'خنک‌کننده CPU',
  monitor: 'مانیتور',
  keyboard: 'کیبورد',
  mouse: 'ماوس',
};

export const CATEGORY_SHORT_LABELS: Record<PartCategory, string> = {
  cpu: 'CPU',
  motherboard: 'Motherboard',
  gpu: 'GPU',
  ram: 'RAM',
  ssd: 'SSD',
  hdd: 'HDD',
  psu: 'PSU',
  case: 'Case',
  cooler: 'CPU Cooler',
  monitor: 'Monitor',
  keyboard: 'Keyboard',
  mouse: 'Mouse',
};

export const BUILDER_STEPS: Array<{
  step: number;
  title: string;
  categories: PartCategory[];
  required: boolean;
}> = [
  { step: 1, title: 'پردازنده', categories: ['cpu'], required: true },
  { step: 2, title: 'مادربرد', categories: ['motherboard'], required: true },
  { step: 3, title: 'کارت گرافیک', categories: ['gpu'], required: false },
  { step: 4, title: 'حافظه رم', categories: ['ram'], required: true },
  { step: 5, title: 'حافظه SSD', categories: ['ssd'], required: true },
  { step: 6, title: 'حافظه HDD', categories: ['hdd'], required: false },
  { step: 7, title: 'پاور', categories: ['psu'], required: true },
  { step: 8, title: 'کیس', categories: ['case'], required: true },
  { step: 9, title: 'خنک‌کننده CPU', categories: ['cooler'], required: false },
  { step: 10, title: 'سایر تجهیزات', categories: ['monitor', 'keyboard', 'mouse'], required: false },
];

export const USAGE_LABELS: Record<UsageType, string> = {
  gaming: 'گیمینگ',
  graphic_design: 'طراحی گرافیک',
  video_editing: 'تدوین ویدئو',
  programming: 'برنامه‌نویسی',
  general: 'استفاده عمومی',
  rendering: 'رندرینگ سه‌بعدی',
};

export const AVAILABILITY_LABELS: Record<string, string> = {
  in_stock: 'موجود',
  limited: 'موجودی محدود',
  out_of_stock: 'ناموجود',
};
