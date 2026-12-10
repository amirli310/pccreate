import type {
  BuildSelection,
  CompatibilityIssue,
  CompatibilityReport,
  CompatibilityStatus,
  FpsReport,
  GameBenchmark,
  HardwarePart,
  PartCategory,
  PowerReport,
  RecommendationOption,
  UsageType,
} from '../types/hardware';
import { CATEGORY_LABELS } from './persian';

function findReplacements(
  allParts: HardwarePart[],
  category: PartCategory,
  predicate: (part: HardwarePart) => boolean
): HardwarePart[] {
  return allParts
    .filter((p) => p.isActive && p.category === category && predicate(p))
    .slice(0, 3);
}

export function calculateBuildTotal(selection: BuildSelection): number {
  let sum = 0;
  for (const part of Object.values(selection)) {
    if (part && Number.isFinite(part.priceToman)) {
      sum += part.priceToman;
    }
  }
  return sum;
}

export function calculatePower(selection: BuildSelection): PowerReport {
  const cpu = selection.cpu;
  const gpu = selection.gpu;
  const mb = selection.motherboard;
  const ram = selection.ram;
  const ssd = selection.ssd;
  const hdd = selection.hdd;
  const cooler = selection.cooler;
  const psu = selection.psu;

  let hasMissingData = false;
  const notes: string[] = [];

  let cpuWatts = 0;
  if (cpu) {
    if (typeof cpu.specs.tdpW === 'number' && cpu.specs.tdpW > 0) {
      // Peak turbo draw is typically ~1.35x nominal TDP for modern desktop CPUs
      cpuWatts = Math.round(cpu.specs.tdpW * 1.25);
    } else {
      hasMissingData = true;
      notes.push(`توان مصرفی دقیق پردازنده ${cpu.name} ثبت نشده است.`);
    }
  }

  let gpuWatts = 0;
  if (gpu) {
    if (typeof gpu.specs.tdpW === 'number' && gpu.specs.tdpW > 0) {
      gpuWatts = Math.round(gpu.specs.tdpW);
    } else {
      hasMissingData = true;
      notes.push(`توان مصرفی دقیق کارت گرافیک ${gpu.name} ثبت نشده است.`);
    }
  }

  let otherWatts = 0;
  if (mb) otherWatts += 45;
  if (ram) otherWatts += Math.max(5, (ram.specs.modulesCount ?? 2) * 4);
  if (ssd) otherWatts += 7;
  if (hdd) otherWatts += 12;
  if (cooler) otherWatts += cooler.specs.coolerType === 'AIO' ? 18 : 6;
  if (selection.case) otherWatts += (selection.case.specs.includedFans ?? 3) * 4;

  const totalEstimatedWatts = cpuWatts + gpuWatts + otherWatts;
  const rawRecommended = totalEstimatedWatts > 0 ? Math.ceil((totalEstimatedWatts * 1.3) / 50) * 50 : 0;
  const recommendedPsuWatts = totalEstimatedWatts > 0 ? Math.max(450, rawRecommended) : 0;

  const selectedPsuWatts = psu?.specs.wattage ?? null;
  if (psu && selectedPsuWatts === null) {
    hasMissingData = true;
    notes.push(`توان اسمی پاور ${psu.name} در دیتابیس ثبت نشده است.`);
  }

  const headroomWatts =
    selectedPsuWatts !== null && totalEstimatedWatts > 0
      ? selectedPsuWatts - totalEstimatedWatts
      : null;

  const headroomPercent =
    selectedPsuWatts !== null && selectedPsuWatts > 0 && headroomWatts !== null
      ? Math.round((headroomWatts / selectedPsuWatts) * 100)
      : null;

  if (totalEstimatedWatts > 0) {
    notes.push('حاشیه اطمینان ۳۰٪ برای راندمان بهینه پاور و پیک‌های لحظه‌ای در نظر گرفته شده است.');
  }

  return {
    cpuWatts,
    gpuWatts,
    otherWatts,
    totalEstimatedWatts,
    recommendedPsuWatts,
    selectedPsuWatts,
    headroomWatts,
    headroomPercent,
    hasMissingData,
    notes,
  };
}

export function checkCompatibility(
  selection: BuildSelection,
  allParts: HardwarePart[] = []
): CompatibilityReport {
  const issues: CompatibilityIssue[] = [];
  const passedChecks: string[] = [];
  let checkedRulesCount = 0;

  const cpu = selection.cpu ?? null;
  const mb = selection.motherboard ?? null;
  const gpu = selection.gpu ?? null;
  const ram = selection.ram ?? null;
  const ssd = selection.ssd ?? null;
  const hdd = selection.hdd ?? null;
  const psu = selection.psu ?? null;
  const pcCase = selection.case ?? null;
  const cooler = selection.cooler ?? null;

  // 1. CPU & Motherboard Socket + BIOS
  if (cpu && mb) {
    checkedRulesCount++;
    if (!cpu.specs.socket || !mb.specs.socket) {
      issues.push({
        id: 'socket-missing',
        severity: 'warning',
        status: 'اطلاعات ناکافی',
        categories: ['cpu', 'motherboard'],
        title: 'اطلاعات سوکت برای بررسی کامل کافی نیست',
        explanation: 'سوکت پردازنده یا مادربرد انتخابی در دیتابیس ثبت نشده است و بدون داده معتبر نمی‌توان سازگاری را تایید کرد.',
        suggestion: 'قطعاتی را انتخاب کنید که مشخصات سوکت آن‌ها به‌طور کامل ثبت شده باشد.',
        replacements: [],
      });
    } else if (cpu.specs.socket !== mb.specs.socket) {
      issues.push({
        id: 'socket-mismatch',
        severity: 'error',
        status: 'ناسازگار',
        categories: ['cpu', 'motherboard'],
        title: `عدم تطابق سوکت پردازنده (${cpu.specs.socket}) و مادربرد (${mb.specs.socket})`,
        explanation: `پردازنده ${cpu.name} از سوکت ${cpu.specs.socket} استفاده می‌کند اما مادربرد ${mb.name} دارای سوکت ${mb.specs.socket} است و امکان نصب فیزیکی وجود ندارد.`,
        suggestion: `مادربردی با سوکت ${cpu.specs.socket} انتخاب کنید یا پردازنده متناسب با سوکت ${mb.specs.socket} برگزینید.`,
        replacements: findReplacements(
          allParts,
          'motherboard',
          (p) => p.specs.socket === cpu.specs.socket
        ),
      });
    } else {
      passedChecks.push(`تطابق سوکت پردازنده و مادربرد (${cpu.specs.socket})`);
      // Check BIOS update note
      checkedRulesCount++;
      if (
        cpu.specs.generationTag &&
        mb.specs.biosUpdateGenerations?.includes(cpu.specs.generationTag)
      ) {
        issues.push({
          id: 'bios-update-needed',
          severity: 'warning',
          status: 'نیازمند بررسی',
          categories: ['cpu', 'motherboard'],
          title: 'احتمال نیاز به آپدیت بایوس مادربرد',
          explanation: `مادربرد ${mb.name} با چیپست ${mb.specs.chipset ?? ''} از پردازنده ${cpu.name} پشتیبانی می‌کند، اما ممکن است برای شناسایی نیاز به نسخه جدیدتر BIOS داشته باشد.`,
          suggestion: 'پیش از خرید، از وجود دکمه BIOS Flashback روی مادربرد یا آپدیت بایوس توسط فروشنده اطمینان حاصل کنید.',
          replacements: [],
        });
      } else {
        passedChecks.push('پشتیبانی پردازنده توسط چیپست مادربرد');
      }
    }
  }

  // 2. RAM Type vs Motherboard & CPU
  if (ram && mb) {
    checkedRulesCount++;
    if (!ram.specs.ramType || !mb.specs.ramType) {
      issues.push({
        id: 'ram-type-missing',
        severity: 'warning',
        status: 'اطلاعات ناکافی',
        categories: ['ram', 'motherboard'],
        title: 'نسل حافظه رم یا مادربرد نامشخص است',
        explanation: 'برای اطمینان از سازگاری نوع رم (DDR4 یا DDR5)، مشخصات استاندارد حافظه در دیتابیس ناقص است.',
        suggestion: 'مشخصات فنی قطعه را تکمیل یا قطعه دیگری انتخاب کنید.',
        replacements: [],
      });
    } else if (ram.specs.ramType !== mb.specs.ramType) {
      issues.push({
        id: 'ram-type-mismatch',
        severity: 'error',
        status: 'ناسازگار',
        categories: ['ram', 'motherboard'],
        title: `ناسازگاری نسل رم (${ram.specs.ramType}) با مادربرد (${mb.specs.ramType})`,
        explanation: `رم ${ram.name} از استاندارد ${ram.specs.ramType} است در حالی که مادربرد ${mb.name} فقط از ${mb.specs.ramType} پشتیبانی می‌کند.`,
        suggestion: `یک ماژول یا کیت رم ${mb.specs.ramType} جایگزین کنید.`,
        replacements: findReplacements(allParts, 'ram', (p) => p.specs.ramType === mb.specs.ramType),
      });
    } else {
      passedChecks.push(`سازگاری استاندارد حافظه رم (${ram.specs.ramType})`);
    }

    // RAM Slots & Max Capacity
    if (typeof ram.specs.modulesCount === 'number' && typeof mb.specs.ramSlots === 'number') {
      checkedRulesCount++;
      if (ram.specs.modulesCount > mb.specs.ramSlots) {
        issues.push({
          id: 'ram-slots-exceeded',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['ram', 'motherboard'],
          title: 'تعداد ماژول‌های رم بیشتر از اسلات مادربرد است',
          explanation: `کیت رم انتخابی شامل ${ram.specs.modulesCount} ماژول است اما مادربرد ${mb.name} فقط ${mb.specs.ramSlots} اسلات رم دارد.`,
          suggestion: 'کیت رم با تعداد ماژول کمتر یا مادربرد ۴ اسلاته انتخاب کنید.',
          replacements: findReplacements(
            allParts,
            'ram',
            (p) =>
              p.specs.ramType === mb.specs.ramType &&
              (p.specs.modulesCount ?? 1) <= (mb.specs.ramSlots ?? 2)
          ),
        });
      } else {
        passedChecks.push(`تعداد ماژول‌های رم متناسب با اسلات‌های مادربرد (${mb.specs.ramSlots} اسلات)`);
      }
    }

    if (typeof ram.specs.capacityGb === 'number' && typeof mb.specs.maxRamGb === 'number') {
      checkedRulesCount++;
      if (ram.specs.capacityGb > mb.specs.maxRamGb) {
        issues.push({
          id: 'ram-capacity-exceeded',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['ram', 'motherboard'],
          title: 'ظرفیت رم بیش از سقف پشتیبانی مادربرد است',
          explanation: `حجم رم ${ram.specs.capacityGb} گیگابایت از حداکثر ظرفیت قابل پشتیبانی مادربرد (${mb.specs.maxRamGb} گیگابایت) بیشتر است.`,
          suggestion: 'حجم رم را مطابق ظرفیت مجاز مادربرد کاهش دهید.',
          replacements: [],
        });
      }
    }
  }

  if (ram && cpu && cpu.specs.supportedMemory && ram.specs.ramType) {
    checkedRulesCount++;
    if (!cpu.specs.supportedMemory.includes(ram.specs.ramType)) {
      issues.push({
        id: 'cpu-ram-mismatch',
        severity: 'error',
        status: 'ناسازگار',
        categories: ['cpu', 'ram'],
        title: `عدم پشتیبانی پردازنده از حافظه ${ram.specs.ramType}`,
        explanation: `پردازنده ${cpu.name} فقط از ${cpu.specs.supportedMemory.join(' / ')} پشتیبانی می‌کند و با رم ${ram.specs.ramType} سازگار نیست.`,
        suggestion: `رم ${cpu.specs.supportedMemory[0]} انتخاب کنید.`,
        replacements: findReplacements(
          allParts,
          'ram',
          (p) => Boolean(p.specs.ramType && cpu.specs.supportedMemory?.includes(p.specs.ramType))
        ),
      });
    } else {
      passedChecks.push(`پشتیبانی کنترلر حافظه پردازنده از ${ram.specs.ramType}`);
    }
  }

  // 3. Motherboard Form Factor vs Case
  if (mb && pcCase) {
    checkedRulesCount++;
    if (!mb.specs.formFactor || !pcCase.specs.supportedFormFactors) {
      issues.push({
        id: 'case-ff-missing',
        severity: 'warning',
        status: 'اطلاعات ناکافی',
        categories: ['motherboard', 'case'],
        title: 'فرم‌فکتور مادربرد یا کیس ناقص است',
        explanation: 'اطلاعات ابعاد فرم‌فکتور مادربرد یا کیس برای تایید جاگیری در دسترس نیست.',
        suggestion: 'مشخصات فرم‌فکتور کیس و مادربرد را بررسی کنید.',
        replacements: [],
      });
    } else if (!pcCase.specs.supportedFormFactors.includes(mb.specs.formFactor)) {
      issues.push({
        id: 'case-ff-mismatch',
        severity: 'error',
        status: 'ناسازگار',
        categories: ['motherboard', 'case'],
        title: `عدم پشتیبانی کیس از فرم‌فکتور ${mb.specs.formFactor}`,
        explanation: `مادربرد ${mb.name} با ابعاد ${mb.specs.formFactor} در کیس ${pcCase.name} (پشتیبانی از ${pcCase.specs.supportedFormFactors.join('، ')}) جا نمی‌گیرد.`,
        suggestion: `کیسی با پشتیبانی از ${mb.specs.formFactor} یا مادربرد کوچک‌تر انتخاب کنید.`,
        replacements: findReplacements(
          allParts,
          'case',
          (p) => Boolean(mb.specs.formFactor && p.specs.supportedFormFactors?.includes(mb.specs.formFactor))
        ),
      });
    } else {
      passedChecks.push(`تطابق فرم‌فکتور مادربرد (${mb.specs.formFactor}) با فضای کیس`);
    }
  }

  // 4. GPU Length vs Case Max GPU Length
  if (gpu && pcCase) {
    checkedRulesCount++;
    if (typeof gpu.specs.lengthMm !== 'number' || typeof pcCase.specs.maxGpuLengthMm !== 'number') {
      issues.push({
        id: 'gpu-length-missing',
        severity: 'warning',
        status: 'اطلاعات ناکافی',
        categories: ['gpu', 'case'],
        title: 'طول کارت گرافیک یا فضای داخلی کیس ثبت نشده است',
        explanation: 'برای جلوگیری از برخورد کارت گرافیک به جلوی کیس، ثبت ابعاد میلی‌متری الزامی است.',
        suggestion: 'ابعاد دقیق طول کارت گرافیک را بررسی کنید.',
        replacements: [],
      });
    } else if (gpu.specs.lengthMm > pcCase.specs.maxGpuLengthMm) {
      issues.push({
        id: 'gpu-length-exceeded',
        severity: 'error',
        status: 'ناسازگار',
        categories: ['gpu', 'case'],
        title: `طول کارت گرافیک (${gpu.specs.lengthMm}mm) از فضای کیس (${pcCase.specs.maxGpuLengthMm}mm) بیشتر است`,
        explanation: `کارت گرافیک ${gpu.name} دارای طول ${gpu.specs.lengthMm} میلی‌متر است که در کیس ${pcCase.name} با حداکثر فضای ${pcCase.specs.maxGpuLengthMm} میلی‌متر نصب نمی‌شود.`,
        suggestion: `کیسی با فضای گرافیک حداقل ${gpu.specs.lengthMm} میلی‌متر انتخاب کنید.`,
        replacements: findReplacements(
          allParts,
          'case',
          (p) => (p.specs.maxGpuLengthMm ?? 0) >= (gpu.specs.lengthMm ?? 0)
        ),
      });
    } else {
      passedChecks.push(
        `فضای کافی برای کارت گرافیک (${gpu.specs.lengthMm}mm در فضای ${pcCase.specs.maxGpuLengthMm}mm)`
      );
    }
  }

  // 5. Cooler Height / Socket / TDP vs Case & CPU
  if (cooler && pcCase) {
    checkedRulesCount++;
    if (cooler.specs.coolerType === 'Air') {
      if (typeof cooler.specs.heightMm !== 'number' || typeof pcCase.specs.maxCoolerHeightMm !== 'number') {
        issues.push({
          id: 'cooler-height-missing',
          severity: 'warning',
          status: 'اطلاعات ناکافی',
          categories: ['cooler', 'case'],
          title: 'ارتفاع خنک‌کننده بادی یا فضای کیس ثبت نشده است',
          explanation: 'ارتفاع خنک‌کننده CPU یا سقف مجاز کیس در دیتابیس کامل نیست.',
          suggestion: 'مشخصات ارتفاع را قبل از خرید تطبیق دهید.',
          replacements: [],
        });
      } else if (cooler.specs.heightMm > pcCase.specs.maxCoolerHeightMm) {
        issues.push({
          id: 'cooler-height-exceeded',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['cooler', 'case'],
          title: `ارتفاع خنک‌کننده (${cooler.specs.heightMm}mm) از سقف کیس (${pcCase.specs.maxCoolerHeightMm}mm) بیشتر است`,
          explanation: `خنک‌کننده ${cooler.name} مانع بسته شدن درب کناری کیس ${pcCase.name} می‌شود.`,
          suggestion: 'خنک‌کننده کوتاه‌تر یا کیس پهن‌تر انتخاب کنید.',
          replacements: findReplacements(
            allParts,
            'cooler',
            (p) =>
              p.specs.coolerType === 'AIO' ||
              (p.specs.heightMm ?? 999) <= (pcCase.specs.maxCoolerHeightMm ?? 0)
          ),
        });
      } else {
        passedChecks.push(`تطابق ارتفاع خنک‌کننده با کیس (${cooler.specs.heightMm}mm)`);
      }
    } else if (cooler.specs.coolerType === 'AIO') {
      if (
        typeof cooler.specs.radiatorMm === 'number' &&
        typeof pcCase.specs.maxRadiatorMm === 'number'
      ) {
        if (cooler.specs.radiatorMm > pcCase.specs.maxRadiatorMm) {
          issues.push({
            id: 'aio-radiator-exceeded',
            severity: 'error',
            status: 'ناسازگار',
            categories: ['cooler', 'case'],
            title: `رادیاتور ${cooler.specs.radiatorMm}mm در کیس جا نمی‌گیرد`,
            explanation: `کیس ${pcCase.name} حداکثر از رادیاتور ${pcCase.specs.maxRadiatorMm} میلی‌متری پشتیبانی می‌کند.`,
            suggestion: 'خنک‌کننده با رادیاتور کوچک‌تر یا کیس بزرگ‌تر انتخاب کنید.',
            replacements: [],
          });
        } else {
          passedChecks.push(`پشتیبانی کیس از رادیاتور ${cooler.specs.radiatorMm}mm`);
        }
      }
    }
  }

  if (cooler && cpu) {
    checkedRulesCount++;
    if (cpu.specs.socket && cooler.specs.supportedSockets) {
      if (!cooler.specs.supportedSockets.includes(cpu.specs.socket)) {
        issues.push({
          id: 'cooler-socket-mismatch',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['cooler', 'cpu'],
          title: `عدم پشتیبانی خنک‌کننده از سوکت ${cpu.specs.socket}`,
          explanation: `پایه نصب خنک‌کننده ${cooler.name} با سوکت ${cpu.specs.socket} سازگار نیست.`,
          suggestion: `خنک‌کننده‌ای با براکت سوکت ${cpu.specs.socket} انتخاب کنید.`,
          replacements: findReplacements(
            allParts,
            'cooler',
            (p) => Boolean(cpu.specs.socket && p.specs.supportedSockets?.includes(cpu.specs.socket))
          ),
        });
      } else {
        passedChecks.push(`پشتیبانی خنک‌کننده از سوکت ${cpu.specs.socket}`);
      }
    }
    if (typeof cpu.specs.tdpW === 'number' && typeof cooler.specs.maxTdpW === 'number') {
      if (cpu.specs.tdpW * 1.15 > cooler.specs.maxTdpW) {
        issues.push({
          id: 'cooler-tdp-warning',
          severity: 'warning',
          status: 'نیازمند بررسی',
          categories: ['cooler', 'cpu'],
          title: 'ظرفیت دفع حرارت خنک‌کننده در مرز توان پردازنده است',
          explanation: `برای پردازنده ${cpu.name} در بار کاری سنگین، خنک‌کننده قوی‌تر دمای پایین‌تری فراهم می‌کند.`,
          suggestion: 'در صورت کاربری رندرینگ یا گیمینگ طولانی، خنک‌کننده با TDP بالاتر انتخاب کنید.',
          replacements: [],
        });
      }
    }
  }

  // 6. Storage Slots (M.2 & SATA)
  if (mb && (ssd || hdd)) {
    checkedRulesCount++;
    const needM2 = ssd && ssd.specs.interface?.toLowerCase().includes('m.2') ? 1 : 0;
    const needSata =
      (ssd && ssd.specs.interface?.toLowerCase().includes('sata') ? 1 : 0) + (hdd ? 1 : 0);

    if (needM2 > 0 && typeof mb.specs.m2Slots === 'number') {
      if (mb.specs.m2Slots < needM2) {
        issues.push({
          id: 'm2-slots-missing',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['ssd', 'motherboard'],
          title: 'مادربرد فاقد اسلات M.2 کافی است',
          explanation: `حافظه ${ssd?.name} نیاز به اسلات M.2 دارد که روی مادربرد ${mb.name} موجود نیست.`,
          suggestion: 'SSD با رابط SATA 2.5 اینچی یا مادربرد دارای اسلات M.2 انتخاب کنید.',
          replacements: [],
        });
      } else {
        passedChecks.push(`تطابق اسلات M.2 مادربرد برای SSD (${mb.specs.m2Slots} اسلات)`);
      }
    }
    if (needSata > 0 && typeof mb.specs.sataPorts === 'number') {
      if (mb.specs.sataPorts < needSata) {
        issues.push({
          id: 'sata-ports-missing',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['hdd', 'motherboard'],
          title: 'پورت SATA مادربرد کافی نیست',
          explanation: 'تعداد درایوهای SATA انتخاب‌شده از پورت‌های مادربرد بیشتر است.',
          suggestion: 'مادربردی با پورت SATA بیشتر انتخاب کنید.',
          replacements: [],
        });
      } else {
        passedChecks.push(`پشتیبانی پورت‌های SATA مادربرد برای درایوهای ذخیره‌سازی`);
      }
    }
  }

  // 7. Power Supply Wattage & Connectors
  if (psu) {
    const power = calculatePower(selection);
    checkedRulesCount++;
    if (power.hasMissingData || power.selectedPsuWatts === null) {
      issues.push({
        id: 'psu-data-incomplete',
        severity: 'warning',
        status: 'اطلاعات ناکافی',
        categories: ['psu'],
        title: 'اطلاعات توان برخی قطعات برای محاسبه دقیق پاور کامل نیست',
        explanation: 'بخشی از قطعات فاقد داده TDP ثبت‌شده هستند و محاسبه حاشیه اطمینان دقیق ممکن نیست.',
        suggestion: 'مشخصات مصرف برق قطعات را بررسی کنید.',
        replacements: [],
      });
    } else if (power.totalEstimatedWatts > 0) {
      if (power.selectedPsuWatts < power.totalEstimatedWatts) {
        issues.push({
          id: 'psu-insufficient',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['psu', 'gpu', 'cpu'],
          title: `توان پاور (${power.selectedPsuWatts}W) کمتر از نیاز سیستم (${power.totalEstimatedWatts}W) است`,
          explanation: `مجموع مصرف تخمینی قطعات ${power.totalEstimatedWatts} وات است و پاور ${psu.name} توان پایدار برای روشن نگه داشتن سیستم زیر بار کامل را ندارد.`,
          suggestion: `پاور با توان حداقل ${power.recommendedPsuWatts} وات انتخاب کنید.`,
          replacements: findReplacements(
            allParts,
            'psu',
            (p) => (p.specs.wattage ?? 0) >= power.recommendedPsuWatts
          ),
        });
      } else if (power.selectedPsuWatts < power.recommendedPsuWatts) {
        issues.push({
          id: 'psu-tight-headroom',
          severity: 'warning',
          status: 'نیازمند بررسی',
          categories: ['psu'],
          title: `حاشیه اطمینان پاور محدود است (توصیه‌شده: ${power.recommendedPsuWatts}W)`,
          explanation: `پاور ${power.selectedPsuWatts} وات سیستم را روشن می‌کند اما برای راندمان بهتر، نویز کمتر و ارتقای آینده حداقل ${power.recommendedPsuWatts} وات پیشنهاد می‌شود.`,
          suggestion: `در صورت امکان پاور ${power.recommendedPsuWatts} وات یا بالاتر انتخاب کنید.`,
          replacements: findReplacements(
            allParts,
            'psu',
            (p) => (p.specs.wattage ?? 0) >= power.recommendedPsuWatts
          ),
        });
      } else {
        passedChecks.push(
          `توان کافی پاور (${power.selectedPsuWatts}W برای نیاز ${power.totalEstimatedWatts}W)`
        );
      }
    }

    // PSU Connectors vs GPU
    if (gpu && gpu.specs.powerConnector && gpu.specs.powerConnector !== 'none') {
      checkedRulesCount++;
      const req = gpu.specs.powerConnector;
      if (req === '16pin-12vhpwr' && (psu.specs.pcie16PinCount ?? 0) < 1 && (psu.specs.pcie8PinCount ?? 0) < 3) {
        issues.push({
          id: 'psu-12vhpwr-missing',
          severity: 'warning',
          status: 'نیازمند بررسی',
          categories: ['psu', 'gpu'],
          title: 'پاور فاقد کابل مستقیم 16-Pin (12VHPWR) است',
          explanation: `کارت گرافیک ${gpu.name} از کانکتور 12VHPWR استفاده می‌کند و پاور انتخابی کابل مستقیم ATX 3.0 ندارد.`,
          suggestion: 'پاور استاندارد ATX 3.0 با کانکتور 16 پین یا حداقل ۳ کابل مجزای 8 پین انتخاب کنید.',
          replacements: findReplacements(
            allParts,
            'psu',
            (p) => (p.specs.pcie16PinCount ?? 0) >= 1
          ),
        });
      } else if (req === '2x8pin' && (psu.specs.pcie8PinCount ?? 0) < 2) {
        issues.push({
          id: 'psu-2x8pin-missing',
          severity: 'error',
          status: 'ناسازگار',
          categories: ['psu', 'gpu'],
          title: 'کمبود کانکتور برق ۸ پین گرافیک روی پاور',
          explanation: `کارت گرافیک ${gpu.name} به دو کانکتور ۸ پین PCIe نیاز دارد اما پاور ${psu.name} فقط ${psu.specs.pcie8PinCount ?? 0} کانکتور دارد.`,
          suggestion: 'پاور با حداقل ۲ کانکتور 8-Pin PCIe انتخاب کنید.',
          replacements: findReplacements(allParts, 'psu', (p) => (p.specs.pcie8PinCount ?? 0) >= 2),
        });
      } else {
        passedChecks.push('تطابق کانکتورهای برق پاور با کارت گرافیک');
      }
    }
  }

  // Determine overall status
  let overallStatus: CompatibilityStatus = 'سازگار';
  if (issues.some((i) => i.status === 'ناسازگار')) {
    overallStatus = 'ناسازگار';
  } else if (issues.some((i) => i.status === 'نیازمند بررسی')) {
    overallStatus = 'نیازمند بررسی';
  } else if (issues.some((i) => i.status === 'اطلاعات ناکافی') || checkedRulesCount === 0) {
    overallStatus = 'اطلاعات ناکافی';
  }

  let summary = '';
  if (checkedRulesCount === 0) {
    summary = 'برای شروع بررسی سازگاری، حداقل دو قطعه مرتبط (مثل پردازنده و مادربرد) را انتخاب کنید.';
  } else if (overallStatus === 'سازگار') {
    summary = `تمام ${passedChecks.length} بررسی فنی با موفقیت تایید شد و تداخلی میان قطعات انتخاب‌شده وجود ندارد.`;
  } else if (overallStatus === 'ناسازگار') {
    const errorCount = issues.filter((i) => i.status === 'ناسازگار').length;
    summary = `${errorCount} ناسازگاری قطعی در پیکربندی فعلی شناسایی شد که پیش از خرید باید اصلاح شود.`;
  } else if (overallStatus === 'نیازمند بررسی') {
    summary = 'قطعات از نظر فیزیکی سازگار هستند اما مواردی مثل آپدیت بایوس یا حاشیه توان پاور نیاز به توجه دارد.';
  } else {
    summary = 'برخی داده‌های فنی قطعات ثبت نشده است؛ برای اعلام قطعی سازگاری، مشخصات کامل مورد نیاز است.';
  }

  return {
    overallStatus,
    checkedRulesCount,
    issues,
    passedChecks,
    summary,
  };
}

export function calculateFps(params: {
  cpu: HardwarePart | null;
  gpu: HardwarePart | null;
  ramGb: number;
  game: GameBenchmark | null;
  resolution: '1080p' | '1440p' | '4K';
  quality: 'Medium' | 'High' | 'Ultra';
}): FpsReport {
  const { cpu, gpu, ramGb, game, resolution, quality } = params;
  if (!cpu || !gpu || !game) {
    return {
      canEstimate: false,
      estimatedAvgFps: null,
      estimatedMinFps: null,
      bottleneck: 'insufficient_data',
      bottleneckText: 'برای تخمین FPS باید پردازنده، کارت گرافیک و بازی را انتخاب کنید.',
      confidence: 'محدود',
      dataSource: 'دیتابیس بنچمارک داخلی pccreate',
      disclaimer: 'بدون انتخاب کامل قطعات مرجع، عدد تخمینی تولید نمی‌شود.',
    };
  }

  if (typeof cpu.specs.perfScore !== 'number' || typeof gpu.specs.perfScore !== 'number') {
    return {
      canEstimate: false,
      estimatedAvgFps: null,
      estimatedMinFps: null,
      bottleneck: 'insufficient_data',
      bottleneckText: 'امتیاز بنچمارک یکی از قطعات انتخاب‌شده در دیتابیس ثبت نشده است.',
      confidence: 'محدود',
      dataSource: game.sourceLabel,
      disclaimer: 'بر اساس قوانین دقت داده، در نبود بنچمارک معتبر عدد ساختگی نمایش داده نمی‌شود.',
    };
  }

  const cpuScore = cpu.specs.perfScore;
  const gpuScore = gpu.specs.perfScore;

  // Resolution scaling adjusts GPU vs CPU sensitivity
  const resMultiplier = resolution === '1080p' ? 1.0 : resolution === '1440p' ? 0.76 : 0.48;
  const qualityMultiplier = quality === 'Medium' ? 1.28 : quality === 'High' ? 1.12 : 1.0;

  const gpuWeightAdjusted =
    resolution === '4K' ? Math.min(0.88, game.gpuWeight + 0.16) : resolution === '1440p' ? Math.min(0.82, game.gpuWeight + 0.08) : game.gpuWeight;
  const cpuWeightAdjusted = 1 - gpuWeightAdjusted;

  // Reference baseline: perfScore 65 = 1.0x game.baseFps1080pUltra
  const combinedIndex =
    (cpuScore / 65) * cpuWeightAdjusted + (gpuScore / 65) * gpuWeightAdjusted;

  const ramPenalty = ramGb < game.minRamGb ? 0.62 : ramGb < game.recommendedRamGb ? 0.91 : 1.0;

  const rawAvg = game.baseFps1080pUltra * combinedIndex * resMultiplier * qualityMultiplier * ramPenalty;
  const estimatedAvgFps = Math.max(12, Math.round(rawAvg));
  const minRatio = ramGb < game.recommendedRamGb ? 0.58 : cpuScore + 18 < gpuScore ? 0.65 : 0.74;
  const estimatedMinFps = Math.max(8, Math.round(estimatedAvgFps * minRatio));

  let bottleneck: FpsReport['bottleneck'] = 'balanced';
  let bottleneckText = 'تناسب بسیار خوبی بین پردازنده و کارت گرافیک در این رزولوشن برقرار است.';

  if (ramGb < game.minRamGb) {
    bottleneck = 'ram_bound';
    bottleneckText = `حافظه رم ${ramGb} گیگابایت کمتر از حداقل پیشنهادی بازی (${game.minRamGb}GB) است و باعث افت فریم لحظه‌ای می‌شود.`;
  } else if (gpuScore - cpuScore >= 18 && resolution === '1080p') {
    bottleneck = 'cpu_bound';
    bottleneckText = `در رزولوشن 1080p پردازنده (${cpu.name}) محدودیت نسبی برای کارت گرافیک قدرتمند شما ایجاد می‌کند.`;
  } else if (cpuScore - gpuScore >= 18 || (resolution === '4K' && gpuScore < 72)) {
    bottleneck = 'gpu_bound';
    bottleneckText = `در این تنظیمات و رزولوشن، کارت گرافیک (${gpu.name}) عامل تعیین‌کننده اصلی سقف فریم‌ریت است.`;
  }

  return {
    canEstimate: true,
    estimatedAvgFps,
    estimatedMinFps,
    bottleneck,
    bottleneckText,
    confidence: game.confidence,
    dataSource: game.sourceLabel,
    disclaimer:
      'اعداد فوق تخمین مهندسی بر اساس داده‌های مرجع بنچمارک هستند و ممکن است بسته به درایور، دما و پچ بازی ±۱۰٪ تغییر کنند.',
  };
}

export function generateRecommendations(params: {
  budgetToman: number;
  usage: UsageType;
  resolution: '1080p' | '1440p' | '4K';
  upgradeable: boolean;
  priority: 'balanced' | 'cpu' | 'gpu';
  parts: HardwarePart[];
}): RecommendationOption[] {
  const { budgetToman, usage, resolution, upgradeable, priority, parts } = params;
  const active = parts.filter((p) => p.isActive && p.availability !== 'out_of_stock');

  const cpus = active.filter((p) => p.category === 'cpu').sort((a, b) => a.priceToman - b.priceToman);
  const gpus = active.filter((p) => p.category === 'gpu').sort((a, b) => a.priceToman - b.priceToman);
  const mbs = active.filter((p) => p.category === 'motherboard').sort((a, b) => a.priceToman - b.priceToman);
  const rams = active.filter((p) => p.category === 'ram').sort((a, b) => a.priceToman - b.priceToman);
  const ssds = active.filter((p) => p.category === 'ssd').sort((a, b) => a.priceToman - b.priceToman);
  const psus = active.filter((p) => p.category === 'psu').sort((a, b) => a.priceToman - b.priceToman);
  const cases = active.filter((p) => p.category === 'case').sort((a, b) => a.priceToman - b.priceToman);
  const coolers = active.filter((p) => p.category === 'cooler').sort((a, b) => a.priceToman - b.priceToman);

  if (!cpus.length || !mbs.length || !rams.length || !ssds.length || !psus.length || !cases.length) {
    return [];
  }

  const needsGpu = usage !== 'general' && usage !== 'programming';
  const effectivePriority =
    priority !== 'balanced'
      ? priority
      : usage === 'gaming' || usage === 'rendering'
      ? 'gpu'
      : usage === 'video_editing' || usage === 'programming'
      ? 'cpu'
      : 'balanced';

  const pickBestConfig = (targetBudget: number, tierTitle: string, tierDescription: string): RecommendationOption | null => {
    // Score candidates and build a strictly compatible configuration closest to targetBudget
    const cpuShare =
      !needsGpu && usage === 'general'
        ? 0.3
        : effectivePriority === 'cpu'
        ? 0.28
        : effectivePriority === 'gpu'
        ? 0.18
        : 0.22;
    const gpuShare =
      !needsGpu && usage === 'general'
        ? 0
        : effectivePriority === 'gpu'
        ? resolution === '4K'
          ? 0.44
          : 0.39
        : effectivePriority === 'cpu'
        ? 0.25
        : 0.34;

    const targetCpuBudget = targetBudget * cpuShare;
    const targetGpuBudget = targetBudget * gpuShare;

    // Filter CPUs: if upgradeable, prefer AM5 or DDR5-capable platform
    let cpuPool = cpus;
    if (!needsGpu && usage === 'general') {
      const igpuCpus = cpus.filter((c) => c.specs.integratedGraphics && c.specs.integratedGraphics !== 'ندارد');
      if (igpuCpus.length) cpuPool = igpuCpus;
    }
    if (upgradeable) {
      const am5 = cpuPool.filter((c) => c.specs.socket === 'AM5');
      if (am5.length && targetBudget >= 42_000_000) cpuPool = am5;
    }

    // Pick CPU closest to targetCpuBudget without breaking budget
    const sortedCpu = [...cpuPool].sort(
      (a, b) => Math.abs(a.priceToman - targetCpuBudget) - Math.abs(b.priceToman - targetCpuBudget)
    );

    for (const cpu of sortedCpu) {
      const compatMbs = mbs.filter(
        (m) =>
          m.specs.socket === cpu.specs.socket &&
          (!upgradeable || m.specs.ramType === 'DDR5')
      );
      const mbPool = compatMbs.length ? compatMbs : mbs.filter((m) => m.specs.socket === cpu.specs.socket);
      if (!mbPool.length) continue;

      // Pick motherboard appropriate for tier
      const mb =
        upgradeable && mbPool.length > 1
          ? mbPool[Math.min(1, mbPool.length - 1)]
          : mbPool[0];

      const compatRams = rams.filter(
        (r) =>
          r.specs.ramType === mb.specs.ramType &&
          (r.specs.modulesCount ?? 2) <= (mb.specs.ramSlots ?? 4) &&
          (usage === 'video_editing' || usage === 'rendering'
            ? (r.specs.capacityGb ?? 16) >= 32
            : (r.specs.capacityGb ?? 16) >= 16)
      );
      const ram = compatRams[0] ?? rams.find((r) => r.specs.ramType === mb.specs.ramType);
      if (!ram) continue;

      let gpu: HardwarePart | null = null;
      if (needsGpu && gpus.length) {
        const sortedGpu = [...gpus].sort(
          (a, b) => Math.abs(a.priceToman - targetGpuBudget) - Math.abs(b.priceToman - targetGpuBudget)
        );
        gpu = sortedGpu[0];
      }

      const ssd =
        targetBudget >= 65_000_000
          ? ssds.find((s) => (s.specs.capacityGb ?? 0) >= 1000) ?? ssds[0]
          : ssds[0];

      const partialPower = calculatePower({ cpu, motherboard: mb, gpu, ram, ssd });
      const minWatts = Math.max(500, partialPower.recommendedPsuWatts + (upgradeable ? 100 : 0));
      const psu =
        psus.find(
          (p) =>
            (p.specs.wattage ?? 0) >= minWatts &&
            (!gpu ||
              gpu.specs.powerConnector !== '16pin-12vhpwr' ||
              (p.specs.pcie16PinCount ?? 0) >= 1 ||
              (p.specs.pcie8PinCount ?? 0) >= 3)
        ) ?? psus[psus.length - 1];

      const pcCase =
        cases.find(
          (c) =>
            (!mb.specs.formFactor || c.specs.supportedFormFactors?.includes(mb.specs.formFactor)) &&
            (!gpu || (c.specs.maxGpuLengthMm ?? 999) >= (gpu.specs.lengthMm ?? 0))
        ) ?? cases[cases.length - 1];

      const cooler =
        coolers.find(
          (cl) =>
            (!cpu.specs.socket || cl.specs.supportedSockets?.includes(cpu.specs.socket)) &&
            (cl.specs.maxTdpW ?? 0) >= (cpu.specs.tdpW ?? 65) &&
            (cl.specs.coolerType === 'AIO' ||
              (cl.specs.heightMm ?? 0) <= (pcCase.specs.maxCoolerHeightMm ?? 999))
        ) ?? null;

      const build: BuildSelection = {
        cpu,
        motherboard: mb,
        gpu,
        ram,
        ssd,
        psu,
        case: pcCase,
        cooler,
      };

      const compat = checkCompatibility(build, parts);
      if (compat.overallStatus === 'ناسازگار') continue;

      const totalPrice = calculateBuildTotal(build);
      const power = calculatePower(build);

      const reasons: RecommendationOption['reasons'] = [
        {
          category: 'cpu',
          partName: cpu.name,
          reason:
            effectivePriority === 'cpu'
              ? `اولویت پردازشی بالا با ${cpu.specs.cores ?? ''} هسته مناسب ${usage === 'video_editing' ? 'تدوین و کدنویسی' : 'پردازش سنگین'}.`
              : `تعادل مناسب قدرت پردازشی و قیمت روی سوکت ${cpu.specs.socket ?? ''}.`,
        },
        {
          category: 'motherboard',
          partName: mb.name,
          reason: `سازگار با سوکت ${mb.specs.socket ?? ''} و حافظه ${mb.specs.ramType ?? ''}${upgradeable ? ' همراه با مسیر ارتقای آینده' : ''}.`,
        },
      ];
      if (gpu) {
        reasons.push({
          category: 'gpu',
          partName: gpu.name,
          reason: `تأمین قدرت گرافیکی مناسب برای رزولوشن ${resolution} با ${gpu.specs.vramGb ?? ''}GB VRAM.`,
        });
      }
      reasons.push({
        category: 'psu',
        partName: psu.name,
        reason: `توان ${psu.specs.wattage ?? ''} وات با حاشیه اطمینان مناسب برای مصرف ${power.totalEstimatedWatts} وات سیستم.`,
      });

      return {
        tierTitle,
        tierDescription,
        parts: build,
        totalPrice,
        estimatedWatts: power.totalEstimatedWatts,
        compatibilityStatus: compat.overallStatus,
        reasons,
      };
    }

    return null;
  };

  const candidates = [
    pickBestConfig(
      Math.round(budgetToman * 0.86),
      'پیکربندی اقتصادی و بهینه',
      'صرفه‌جویی در هزینه با حفظ سازگاری کامل و قطعات استاندارد'
    ),
    pickBestConfig(
      budgetToman,
      'پیکربندی متعادل پیشنهادی',
      `بهترین توازن قیمت و کارایی متناسب با بودجه و هدف ${resolution}`
    ),
    pickBestConfig(
      Math.round(budgetToman * 1.12),
      'پیکربندی ارتقایافته حداکثر کارایی',
      'افزایش سقف عملکرد با اختلاف بودجه جزئی برای طول عمر بیشتر'
    ),
  ].filter((c): c is RecommendationOption => c !== null);

  // Deduplicate identical part sets
  const seen = new Set<string>();
  return candidates.filter((opt) => {
    const key = [
      opt.parts.cpu?.id,
      opt.parts.motherboard?.id,
      opt.parts.gpu?.id,
      opt.parts.ram?.id,
      opt.parts.psu?.id,
    ].join('-');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getCategoryLabel(cat: PartCategory): string {
  return CATEGORY_LABELS[cat] ?? cat;
}
