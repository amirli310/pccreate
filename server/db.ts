import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  Article,
  GameBenchmark,
  HardwarePart,
  PartCategory,
  RecommendedSystem,
  SavedBuild,
  SiteSettings,
  UserProfile,
} from '../src/types/hardware';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'pccreate.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  specs_json TEXT NOT NULL,
  price_toman INTEGER NOT NULL DEFAULT 0,
  availability TEXT NOT NULL DEFAULT 'in_stock',
  description TEXT NOT NULL DEFAULT '',
  product_url TEXT NOT NULL DEFAULT '',
  is_demo_data INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  is_blocked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_builds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  share_code TEXT NOT NULL UNIQUE,
  user_id INTEGER NULL,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  part_ids_json TEXT NOT NULL,
  total_price INTEGER NOT NULL DEFAULT 0,
  compatibility_status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS user_favorites (
  user_id INTEGER NOT NULL,
  part_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, part_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (part_id) REFERENCES parts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS recommended_systems (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  usage_label TEXT NOT NULL,
  usage_type TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  target_budget_toman INTEGER NOT NULL DEFAULT 0,
  part_ids_json TEXT NOT NULL,
  is_published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  content_html TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL,
  seo_title TEXT NOT NULL,
  seo_description TEXT NOT NULL,
  read_time_minutes INTEGER NOT NULL DEFAULT 5,
  is_published INTEGER NOT NULL DEFAULT 1,
  published_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS game_benchmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  genre TEXT NOT NULL,
  base_fps_1080p_ultra INTEGER NOT NULL,
  cpu_weight REAL NOT NULL,
  gpu_weight REAL NOT NULL,
  min_ram_gb INTEGER NOT NULL,
  recommended_ram_gb INTEGER NOT NULL,
  source_label TEXT NOT NULL,
  confidence TEXT NOT NULL DEFAULT 'متوسط'
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL
);
`);

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'pccreate.ir',
  primaryColor: '#277CEA',
  contactEmail: 'support@pccreate.ir',
  contactPhone: '021-88401200',
  address: 'تهران، خیابان ولیعصر، مرکز تخصصی سخت‌افزار pccreate',
  telegramUrl: 'https://t.me/pccreate_ir',
  instagramUrl: 'https://instagram.com/pccreate.ir',
  githubUrl: 'https://github.com/pccreate-ir',
  seoTitle: 'pccreate.ir | پلتفرم تخصصی اسمبل آنلاین و بررسی سازگاری قطعات کامپیوتر',
  seoDescription:
    'انتخاب آگاهانه قطعات کامپیوتر، اسمبل آنلاین هوشمند، بررسی دقیق سازگاری سخت‌افزار، محاسبه توان پاور و تخمین FPS بازی‌ها.',
  toolsEnabled: {
    builder: true,
    compatibility: true,
    recommendation: true,
    compare: true,
    powerCalculator: true,
    fpsCalculator: true,
  },
};

export function logActivity(actor: string, action: string): void {
  db.prepare('INSERT INTO activity_logs (actor, action, created_at) VALUES (?, ?, ?)').run(
    actor,
    action,
    new Date().toISOString()
  );
}

export function rowToPart(row: Record<string, unknown>): HardwarePart {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    brand: String(row.brand),
    category: String(row.category) as PartCategory,
    imageUrl: String(row.image_url ?? ''),
    specs: JSON.parse(String(row.specs_json ?? '{}')),
    priceToman: Number(row.price_toman),
    availability: String(row.availability) as HardwarePart['availability'],
    description: String(row.description ?? ''),
    productUrl: String(row.product_url ?? ''),
    isDemoData: Boolean(row.is_demo_data),
    isActive: Boolean(row.is_active),
    updatedAt: String(row.updated_at),
  };
}

export function rowToArticle(row: Record<string, unknown>): Article {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category),
    excerpt: String(row.excerpt),
    contentHtml: String(row.content_html),
    imageUrl: String(row.image_url ?? ''),
    author: String(row.author),
    seoTitle: String(row.seo_title),
    seoDescription: String(row.seo_description),
    readTimeMinutes: Number(row.read_time_minutes),
    isPublished: Boolean(row.is_published),
    publishedAt: String(row.published_at),
  };
}

export function rowToRecommendedSystem(row: Record<string, unknown>): RecommendedSystem {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    usageLabel: String(row.usage_label),
    usageType: String(row.usage_type) as RecommendedSystem['usageType'],
    imageUrl: String(row.image_url ?? ''),
    description: String(row.description),
    targetBudgetToman: Number(row.target_budget_toman),
    partIds: JSON.parse(String(row.part_ids_json ?? '{}')),
    isPublished: Boolean(row.is_published),
    updatedAt: String(row.updated_at),
  };
}

export function rowToBenchmark(row: Record<string, unknown>): GameBenchmark {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    genre: String(row.genre),
    baseFps1080pUltra: Number(row.base_fps_1080p_ultra),
    cpuWeight: Number(row.cpu_weight),
    gpuWeight: Number(row.gpu_weight),
    minRamGb: Number(row.min_ram_gb),
    recommendedRamGb: Number(row.recommended_ram_gb),
    sourceLabel: String(row.source_label),
    confidence: String(row.confidence) as GameBenchmark['confidence'],
  };
}

export function rowToUser(row: Record<string, unknown>): UserProfile {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role) as 'user' | 'admin',
    isBlocked: Boolean(row.is_blocked),
    createdAt: String(row.created_at),
  };
}

export function rowToSavedBuild(row: Record<string, unknown>): SavedBuild {
  return {
    id: Number(row.id),
    shareCode: String(row.share_code),
    userId: row.user_id !== null && row.user_id !== undefined ? Number(row.user_id) : null,
    title: String(row.title),
    notes: String(row.notes ?? ''),
    partIds: JSON.parse(String(row.part_ids_json ?? '{}')),
    totalPrice: Number(row.total_price),
    compatibilityStatus: String(row.compatibility_status) as SavedBuild['compatibilityStatus'],
    createdAt: String(row.created_at),
  };
}

export function getSiteSettings(): SiteSettings {
  const row = db
    .prepare('SELECT setting_value FROM site_settings WHERE setting_key = ?')
    .get('config') as { setting_value?: string } | undefined;
  if (!row?.setting_value) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.setting_value) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function seedDatabaseIfEmpty(): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM parts').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const now = new Date().toISOString();

  // Save default settings
  db.prepare('INSERT OR IGNORE INTO site_settings (setting_key, setting_value) VALUES (?, ?)').run(
    'config',
    JSON.stringify(DEFAULT_SETTINGS)
  );

  const seedParts: Array<Omit<HardwarePart, 'id' | 'updatedAt'>> = [
    // CPUs
    {
      slug: 'intel-core-i5-12400f',
      name: 'Intel Core i5-12400F',
      brand: 'Intel',
      category: 'cpu',
      imageUrl: '/src/assets/images/article_cpu_guide_1796938876553.jpg',
      specs: {
        socket: 'LGA1700',
        cores: 6,
        threads: 12,
        baseClockGhz: 2.5,
        boostClockGhz: 4.4,
        tdpW: 65,
        architecture: 'Alder Lake',
        supportedMemory: ['DDR4', 'DDR5'],
        integratedGraphics: 'ندارد',
        generationTag: 'intel-12',
        perfScore: 58,
      },
      priceToman: 8_900_000,
      availability: 'in_stock',
      description: 'پردازنده اقتصادی و خوش‌قیمت نسل ۱۲ اینتل برای سیستم‌های گیمینگ میان‌رده.',
      productUrl: '#part-intel-12400f',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'intel-core-i5-14400f',
      name: 'Intel Core i5-14400F',
      brand: 'Intel',
      category: 'cpu',
      imageUrl: '/src/assets/images/article_cpu_guide_1796938876553.jpg',
      specs: {
        socket: 'LGA1700',
        cores: 10,
        threads: 16,
        baseClockGhz: 2.5,
        boostClockGhz: 4.7,
        tdpW: 65,
        architecture: 'Raptor Lake Refresh',
        supportedMemory: ['DDR4', 'DDR5'],
        integratedGraphics: 'ندارد',
        generationTag: 'intel-14',
        perfScore: 68,
      },
      priceToman: 12_800_000,
      availability: 'in_stock',
      description: 'پردازنده ۱۰ هسته‌ای نسل ۱۴ اینتل با تعادل عالی برای بازی و تدوین نیمه‌حرفه‌ای.',
      productUrl: '#part-intel-14400f',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'intel-core-i7-14700k',
      name: 'Intel Core i7-14700K',
      brand: 'Intel',
      category: 'cpu',
      imageUrl: '/src/assets/images/article_cpu_guide_1796938876553.jpg',
      specs: {
        socket: 'LGA1700',
        cores: 20,
        threads: 28,
        baseClockGhz: 3.4,
        boostClockGhz: 5.6,
        tdpW: 125,
        architecture: 'Raptor Lake Refresh',
        supportedMemory: ['DDR4', 'DDR5'],
        integratedGraphics: 'Intel UHD 770',
        generationTag: 'intel-14',
        perfScore: 86,
      },
      priceToman: 24_500_000,
      availability: 'in_stock',
      description: 'پردازنده قدرتمند ۲۰ هسته‌ای مناسب رندرینگ، تدوین 4K و گیمینگ حرفه‌ای.',
      productUrl: '#part-intel-14700k',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'amd-ryzen-5-7600',
      name: 'AMD Ryzen 5 7600',
      brand: 'AMD',
      category: 'cpu',
      imageUrl: '/src/assets/images/article_cpu_guide_1796938876553.jpg',
      specs: {
        socket: 'AM5',
        cores: 6,
        threads: 12,
        baseClockGhz: 3.8,
        boostClockGhz: 5.1,
        tdpW: 65,
        architecture: 'Zen 4',
        supportedMemory: ['DDR5'],
        integratedGraphics: 'AMD Radeon Graphics',
        generationTag: 'ryzen-7000',
        perfScore: 71,
      },
      priceToman: 13_400_000,
      availability: 'in_stock',
      description: 'پردازنده کم‌مصرف و سریع پلتفرم AM5 با آینده‌نگری کامل برای ارتقای بعدی.',
      productUrl: '#part-ryzen-7600',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'amd-ryzen-7-7800x3d',
      name: 'AMD Ryzen 7 7800X3D',
      brand: 'AMD',
      category: 'cpu',
      imageUrl: '/src/assets/images/article_cpu_guide_1796938876553.jpg',
      specs: {
        socket: 'AM5',
        cores: 8,
        threads: 16,
        baseClockGhz: 4.2,
        boostClockGhz: 5.0,
        tdpW: 120,
        architecture: 'Zen 4 3D V-Cache',
        supportedMemory: ['DDR5'],
        integratedGraphics: 'AMD Radeon Graphics',
        generationTag: 'ryzen-7000',
        perfScore: 93,
      },
      priceToman: 26_200_000,
      availability: 'limited',
      description: 'یکی از سریع‌ترین پردازنده‌های گیمینگ جهان با فناوری کش سه‌بعدی 3D V-Cache.',
      productUrl: '#part-ryzen-7800x3d',
      isDemoData: true,
      isActive: true,
    },

    // Motherboards
    {
      slug: 'asus-prime-h610m-k-d4',
      name: 'ASUS PRIME H610M-K D4',
      brand: 'ASUS',
      category: 'motherboard',
      imageUrl: '',
      specs: {
        socket: 'LGA1700',
        chipset: 'H610',
        formFactor: 'Micro-ATX',
        ramType: 'DDR4',
        ramSlots: 2,
        maxRamGb: 64,
        m2Slots: 1,
        sataPorts: 4,
        portsSummary: 'HDMI, D-Sub, USB 3.2 Gen1, Gb LAN',
        biosUpdateGenerations: ['intel-14'],
      },
      priceToman: 5_400_000,
      availability: 'in_stock',
      description: 'مادربرد اقتصادی سوکت LGA1700 با پشتیبانی از حافظه DDR4 و یک اسلات M.2.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'msi-pro-b760m-a-wifi-ddr5',
      name: 'MSI PRO B760M-A WIFI DDR5',
      brand: 'MSI',
      category: 'motherboard',
      imageUrl: '',
      specs: {
        socket: 'LGA1700',
        chipset: 'B760',
        formFactor: 'Micro-ATX',
        ramType: 'DDR5',
        ramSlots: 4,
        maxRamGb: 192,
        m2Slots: 2,
        sataPorts: 4,
        portsSummary: '2x M.2, Wi-Fi 6E, 2.5G LAN, USB-C',
        biosUpdateGenerations: ['intel-14'],
      },
      priceToman: 11_200_000,
      availability: 'in_stock',
      description: 'مادربرد خوش‌ساخت با مدار تغذیه مناسب، ۴ اسلات DDR5 و وای‌فای داخلی.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'asus-tuf-z790-plus-wifi',
      name: 'ASUS TUF GAMING Z790-PLUS WIFI',
      brand: 'ASUS',
      category: 'motherboard',
      imageUrl: '',
      specs: {
        socket: 'LGA1700',
        chipset: 'Z790',
        formFactor: 'ATX',
        ramType: 'DDR5',
        ramSlots: 4,
        maxRamGb: 192,
        m2Slots: 4,
        sataPorts: 4,
        portsSummary: '4x M.2 PCIe 4.0, Wi-Fi 6E, USB 3.2 Gen 2x2 Type-C',
      },
      priceToman: 17_800_000,
      availability: 'in_stock',
      description: 'مادربرد رده‌بالای سری TUF با مدار تغذیه ۱۶+۱ فاز برای پردازنده‌های سری K.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'msi-pro-b650m-p',
      name: 'MSI PRO B650M-P',
      brand: 'MSI',
      category: 'motherboard',
      imageUrl: '',
      specs: {
        socket: 'AM5',
        chipset: 'B650',
        formFactor: 'Micro-ATX',
        ramType: 'DDR5',
        ramSlots: 4,
        maxRamGb: 192,
        m2Slots: 2,
        sataPorts: 4,
        portsSummary: '2x M.2, 2.5G LAN, DisplayPort, HDMI',
      },
      priceToman: 9_600_000,
      availability: 'in_stock',
      description: 'مادربرد اقتصادی و مطمئن پلتفرم AM5 با ۴ اسلات DDR5 و ۲ اسلات NVMe.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'asus-tuf-b650-plus-wifi',
      name: 'ASUS TUF GAMING B650-PLUS WIFI',
      brand: 'ASUS',
      category: 'motherboard',
      imageUrl: '',
      specs: {
        socket: 'AM5',
        chipset: 'B650',
        formFactor: 'ATX',
        ramType: 'DDR5',
        ramSlots: 4,
        maxRamGb: 128,
        m2Slots: 3,
        sataPorts: 4,
        portsSummary: 'PCIe 5.0 M.2, Wi-Fi 6, 2.5G LAN, BIOS Flashback',
      },
      priceToman: 14_900_000,
      availability: 'in_stock',
      description: 'مادربرد ATX با دوام بالا، ۳ اسلات M.2 و دکمه بایوس فلش‌بک برای پلتفرم AM5.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // GPUs
    {
      slug: 'asus-dual-rtx-3060-12gb',
      name: 'ASUS Dual RTX 3060 OC 12GB',
      brand: 'ASUS',
      category: 'gpu',
      imageUrl: '',
      specs: {
        vramGb: 12,
        vramType: 'GDDR6',
        tdpW: 170,
        lengthMm: 200,
        interface: 'PCIe 4.0 x16',
        architecture: 'Ampere',
        powerConnector: '1x8pin',
        perfScore: 52,
      },
      priceToman: 19_200_000,
      availability: 'in_stock',
      description: 'کارت گرافیک با ۱۲ گیگابایت حافظه VRAM مناسب گیمینگ 1080p و نرم‌افزارهای سه‌بعدی.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'gigabyte-rtx-4060-windforce-8gb',
      name: 'Gigabyte RTX 4060 Windforce OC 8GB',
      brand: 'Gigabyte',
      category: 'gpu',
      imageUrl: '',
      specs: {
        vramGb: 8,
        vramType: 'GDDR6',
        tdpW: 115,
        lengthMm: 192,
        interface: 'PCIe 4.0 x8',
        architecture: 'Ada Lovelace',
        powerConnector: '1x8pin',
        perfScore: 61,
      },
      priceToman: 21_500_000,
      availability: 'in_stock',
      description: 'کارت گرافیک کم‌مصرف نسل ۴۰ انویدیا با پشتیبانی از DLSS 3 و Frame Generation.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'asus-dual-rtx-4070-super-12gb',
      name: 'ASUS Dual RTX 4070 Super OC 12GB',
      brand: 'ASUS',
      category: 'gpu',
      imageUrl: '',
      specs: {
        vramGb: 12,
        vramType: 'GDDR6X',
        tdpW: 220,
        lengthMm: 267,
        interface: 'PCIe 4.0 x16',
        architecture: 'Ada Lovelace',
        powerConnector: '16pin-12vhpwr',
        perfScore: 81,
      },
      priceToman: 41_800_000,
      availability: 'in_stock',
      description: 'گزینه ایده‌آل برای گیمینگ 1440p Ultra، رندرینگ GPU و هوش مصنوعی محلی.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'sapphire-pulse-rx-7800-xt-16gb',
      name: 'Sapphire PULSE RX 7800 XT 16GB',
      brand: 'Sapphire',
      category: 'gpu',
      imageUrl: '',
      specs: {
        vramGb: 16,
        vramType: 'GDDR6',
        tdpW: 263,
        lengthMm: 280,
        interface: 'PCIe 4.0 x16',
        architecture: 'RDNA 3',
        powerConnector: '2x8pin',
        perfScore: 79,
      },
      priceToman: 35_900_000,
      availability: 'in_stock',
      description: 'قدرت رستر بالا همراه با ۱۶ گیگابایت حافظه گرافیکی برای رزولوشن QHD.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'msi-rtx-4080-super-gaming-x-slim',
      name: 'MSI RTX 4080 SUPER Gaming X Slim 16GB',
      brand: 'MSI',
      category: 'gpu',
      imageUrl: '',
      specs: {
        vramGb: 16,
        vramType: 'GDDR6X',
        tdpW: 320,
        lengthMm: 322,
        interface: 'PCIe 4.0 x16',
        architecture: 'Ada Lovelace',
        powerConnector: '16pin-12vhpwr',
        perfScore: 94,
      },
      priceToman: 74_000_000,
      availability: 'limited',
      description: 'کارت پرچم‌دار مناسب گیمینگ 4K و پروژه‌های سنگین رندر و تدوین ویدئو.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // RAM
    {
      slug: 'corsair-vengeance-lpx-16gb-ddr4',
      name: 'Corsair Vengeance LPX 16GB (2x8GB) DDR4 3200MHz',
      brand: 'Corsair',
      category: 'ram',
      imageUrl: '',
      specs: { ramType: 'DDR4', capacityGb: 16, modulesCount: 2, speedMhz: 3200, clLatency: 16 },
      priceToman: 3_100_000,
      availability: 'in_stock',
      description: 'کیت رم دوکاناله استاندارد با ارتفاع کوتاه مناسب خنک‌کننده‌های بادی بزرگ.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'kingston-fury-beast-32gb-ddr4',
      name: 'Kingston FURY Beast 32GB (2x16GB) DDR4 3600MHz',
      brand: 'Kingston',
      category: 'ram',
      imageUrl: '',
      specs: { ramType: 'DDR4', capacityGb: 32, modulesCount: 2, speedMhz: 3600, clLatency: 18 },
      priceToman: 5_400_000,
      availability: 'in_stock',
      description: 'حافظه ۳۲ گیگابایتی DDR4 مناسب سیستم‌های ادیت، برنامه‌نویسی و مالتی‌تسکینگ.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'corsair-vengeance-32gb-ddr5-5600',
      name: 'Corsair Vengeance 32GB (2x16GB) DDR5 5600MHz',
      brand: 'Corsair',
      category: 'ram',
      imageUrl: '',
      specs: { ramType: 'DDR5', capacityGb: 32, modulesCount: 2, speedMhz: 5600, clLatency: 36 },
      priceToman: 7_200_000,
      availability: 'in_stock',
      description: 'کیت رم DDR5 با پایداری بالا برای مادربردهای نسل جدید اینتل و AMD.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'gskill-trident-z5-neo-32gb-ddr5-6000',
      name: 'G.Skill Trident Z5 Neo 32GB (2x16GB) DDR5 6000MHz',
      brand: 'G.Skill',
      category: 'ram',
      imageUrl: '',
      specs: { ramType: 'DDR5', capacityGb: 32, modulesCount: 2, speedMhz: 6000, clLatency: 30 },
      priceToman: 8_900_000,
      availability: 'in_stock',
      description: 'رم با تاخیر پایین CL30 و پروفایل EXPO/XMP مناسب پردازنده‌های رایزن ۷۰۰۰.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // SSD
    {
      slug: 'wd-blue-sn580-500gb',
      name: 'Western Digital Blue SN580 500GB NVMe',
      brand: 'Western Digital',
      category: 'ssd',
      imageUrl: '',
      specs: { interface: 'NVMe M.2', capacityGb: 500, readMbS: 4000, writeMbS: 3600 },
      priceToman: 2_900_000,
      availability: 'in_stock',
      description: 'حافظه NVMe PCIe 4.0 اقتصادی برای سیستم‌عامل و برنامه‌های روزمره.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'samsung-990-evo-1tb',
      name: 'Samsung 990 EVO 1TB NVMe M.2',
      brand: 'Samsung',
      category: 'ssd',
      imageUrl: '',
      specs: { interface: 'NVMe M.2', capacityGb: 1000, readMbS: 5000, writeMbS: 4200 },
      priceToman: 5_900_000,
      availability: 'in_stock',
      description: 'درایو ۱ ترابایتی پرسرعت سامسونگ با دوام بالا و مصرف انرژی بهینه.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'kingston-kc3000-2tb',
      name: 'Kingston KC3000 2TB PCIe 4.0 NVMe',
      brand: 'Kingston',
      category: 'ssd',
      imageUrl: '',
      specs: { interface: 'NVMe M.2', capacityGb: 2000, readMbS: 7000, writeMbS: 7000 },
      priceToman: 11_400_000,
      availability: 'in_stock',
      description: 'حافظه پرچم‌دار ۲ ترابایتی با سرعت ۷۰۰۰ مگابایت بر ثانیه مناسب پروژه‌های تدوین.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // HDD
    {
      slug: 'wd-blue-2tb-hdd',
      name: 'Western Digital Blue 2TB 7200RPM',
      brand: 'Western Digital',
      category: 'hdd',
      imageUrl: '',
      specs: { interface: 'SATA 3.5"', capacityGb: 2000, rpm: 7200 },
      priceToman: 3_700_000,
      availability: 'in_stock',
      description: 'هارد دیسک ۲ ترابایتی برای آرشیو فایل‌ها و بازی‌ها.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'seagate-barracuda-4tb-hdd',
      name: 'Seagate Barracuda 4TB 5400RPM',
      brand: 'Seagate',
      category: 'hdd',
      imageUrl: '',
      specs: { interface: 'SATA 3.5"', capacityGb: 4000, rpm: 5400 },
      priceToman: 6_100_000,
      availability: 'in_stock',
      description: 'فضای ذخیره‌سازی حجیم ۴ ترابایتی کم‌صدا برای آرشیو ویدئو.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // PSU
    {
      slug: 'green-gp550a-eco',
      name: 'Green GP550A-ECO Rev3.1 550W',
      brand: 'Green',
      category: 'psu',
      imageUrl: '/src/assets/images/article_psu_guide_1796938877489.jpg',
      specs: {
        wattage: 550,
        efficiency: '80+ Bronze',
        modular: 'غیر ماژولار',
        eps8PinCount: 1,
        pcie8PinCount: 2,
        pcie16PinCount: 0,
        sataConnectors: 5,
      },
      priceToman: 3_200_000,
      availability: 'in_stock',
      description: 'پاور ۵۵۰ وات مناسب سیستم‌های اداری و گیمینگ اقتصادی تا سطح RTX 4060.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'coolermaster-mwe-gold-650-v2',
      name: 'Cooler Master MWE Gold 650 V2 650W',
      brand: 'Cooler Master',
      category: 'psu',
      imageUrl: '/src/assets/images/article_psu_guide_1796938877489.jpg',
      specs: {
        wattage: 650,
        efficiency: '80+ Gold',
        modular: 'تمام ماژولار',
        eps8PinCount: 2,
        pcie8PinCount: 4,
        pcie16PinCount: 0,
        sataConnectors: 6,
      },
      priceToman: 5_600_000,
      availability: 'in_stock',
      description: 'پاور تمام‌ماژولار با استاندارد 80+ Gold و پایداری ولتاژ عالی.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'msi-mag-a750gl-pcie5',
      name: 'MSI MAG A750GL PCIe5 750W',
      brand: 'MSI',
      category: 'psu',
      imageUrl: '/src/assets/images/article_psu_guide_1796938877489.jpg',
      specs: {
        wattage: 750,
        efficiency: '80+ Gold',
        modular: 'تمام ماژولار ATX 3.0',
        eps8PinCount: 2,
        pcie8PinCount: 4,
        pcie16PinCount: 1,
        sataConnectors: 8,
      },
      priceToman: 7_400_000,
      availability: 'in_stock',
      description: 'پاور ۷۵۰ وات استاندارد ATX 3.0 دارای کابل مستقیم 12VHPWR برای سری RTX 40.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'asus-tuf-gaming-850w-gold',
      name: 'ASUS TUF Gaming 850W Gold ATX 3.0',
      brand: 'ASUS',
      category: 'psu',
      imageUrl: '/src/assets/images/article_psu_guide_1796938877489.jpg',
      specs: {
        wattage: 850,
        efficiency: '80+ Gold',
        modular: 'تمام ماژولار ATX 3.0',
        eps8PinCount: 2,
        pcie8PinCount: 4,
        pcie16PinCount: 1,
        sataConnectors: 8,
      },
      priceToman: 9_800_000,
      availability: 'in_stock',
      description: 'پاور قدرتمند ۸۵۰ وات با خازن‌های ژاپنی و استاندارد ATX 3.0 برای کارت‌های پرچم‌دار.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // Case
    {
      slug: 'deepcool-macube-110',
      name: 'DeepCool MACUBE 110',
      brand: 'DeepCool',
      category: 'case',
      imageUrl: '/src/assets/images/preset_esports_pc_1796938877087.jpg',
      specs: {
        supportedFormFactors: ['Micro-ATX', 'Mini-ITX'],
        maxGpuLengthMm: 320,
        maxCoolerHeightMm: 165,
        maxRadiatorMm: 280,
        includedFans: 1,
      },
      priceToman: 3_600_000,
      availability: 'in_stock',
      description: 'کیس جمع‌وجور و مینیمال مخصوص مادربردهای Micro-ATX با درب مگنتی.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'green-griffin-g2',
      name: 'Green GRIFFIN G2',
      brand: 'Green',
      category: 'case',
      imageUrl: '/src/assets/images/preset_esports_pc_1796938877087.jpg',
      specs: {
        supportedFormFactors: ['ATX', 'Micro-ATX', 'Mini-ITX'],
        maxGpuLengthMm: 340,
        maxCoolerHeightMm: 160,
        maxRadiatorMm: 240,
        includedFans: 4,
      },
      priceToman: 4_300_000,
      availability: 'in_stock',
      description: 'کیس با گردش هوای خوب و ۴ فن نصب‌شده پیش‌فرض مناسب سیستم‌های گیمینگ.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'corsair-4000d-airflow',
      name: 'Corsair 4000D Airflow',
      brand: 'Corsair',
      category: 'case',
      imageUrl: '/src/assets/images/preset_workstation_pc_1796938876548.jpg',
      specs: {
        supportedFormFactors: ['ATX', 'Micro-ATX', 'Mini-ITX'],
        maxGpuLengthMm: 360,
        maxCoolerHeightMm: 170,
        maxRadiatorMm: 360,
        includedFans: 2,
      },
      priceToman: 6_900_000,
      availability: 'in_stock',
      description: 'یکی از محبوب‌ترین کیس‌های Mid-Tower با پنل مش تهویه بالا و مدیریت کابل تمیز.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'lian-li-lancool-216',
      name: 'Lian Li Lancool 216',
      brand: 'Lian Li',
      category: 'case',
      imageUrl: '/src/assets/images/hero_gaming_pc_1796938876526.jpg',
      specs: {
        supportedFormFactors: ['E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX'],
        maxGpuLengthMm: 392,
        maxCoolerHeightMm: 180,
        maxRadiatorMm: 360,
        includedFans: 3,
      },
      priceToman: 8_400_000,
      availability: 'in_stock',
      description: 'کیس مهندسی‌شده با فضای بسیار باز برای کارت‌های سری ۴۰۸۰/۴۰۹۰ و رادیاتور ۳۶۰.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // Coolers
    {
      slug: 'deepcool-ak400-zero-dark',
      name: 'DeepCool AK400 Zero Dark',
      brand: 'DeepCool',
      category: 'cooler',
      imageUrl: '',
      specs: {
        coolerType: 'Air',
        heightMm: 155,
        supportedSockets: ['LGA1700', 'LGA1200', 'AM5', 'AM4'],
        maxTdpW: 220,
      },
      priceToman: 2_300_000,
      availability: 'in_stock',
      description: 'خنک‌کننده بادی کم‌صدا و کارآمد برای پردازنده‌های میان‌رده با ارتفاع ۱۵۵ میلی‌متر.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'noctua-nh-d15-chromax',
      name: 'Noctua NH-D15 chromax.black',
      brand: 'Noctua',
      category: 'cooler',
      imageUrl: '',
      specs: {
        coolerType: 'Air',
        heightMm: 165,
        supportedSockets: ['LGA1700', 'LGA1200', 'AM5', 'AM4'],
        maxTdpW: 250,
      },
      priceToman: 7_200_000,
      availability: 'in_stock',
      description: 'مرجع خنک‌کننده‌های بادی دوبرجه با دوام بی‌نظیر و نویز بسیار پایین.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'deepcool-ls720-se-360',
      name: 'DeepCool LS720 SE 360mm AIO',
      brand: 'DeepCool',
      category: 'cooler',
      imageUrl: '',
      specs: {
        coolerType: 'AIO',
        radiatorMm: 360,
        supportedSockets: ['LGA1700', 'AM5', 'AM4'],
        maxTdpW: 300,
      },
      priceToman: 7_800_000,
      availability: 'in_stock',
      description: 'واترکولر ۳۶۰ میلی‌متری قدرتمند مناسب پردازنده‌های رده‌بالا در بار پردازشی طولانی.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },

    // Peripherals: Monitor, Keyboard, Mouse
    {
      slug: 'lg-ultragear-24gn65r',
      name: 'LG UltraGear 24GN65R 24" 1080p 144Hz',
      brand: 'LG',
      category: 'monitor',
      imageUrl: '',
      specs: { sizeInch: 24, resolution: '1920x1080', refreshRateHz: 144, panelType: 'IPS' },
      priceToman: 11_500_000,
      availability: 'in_stock',
      description: 'مانیتور گیمینگ IPS سریع با نرخ نوسازی ۱۴۴ هرتز مناسب بازی‌های رقابتی.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'asus-tuf-vg27aq',
      name: 'ASUS TUF Gaming VG27AQ 27" 1440p 165Hz',
      brand: 'ASUS',
      category: 'monitor',
      imageUrl: '',
      specs: { sizeInch: 27, resolution: '2560x1440', refreshRateHz: 165, panelType: 'IPS' },
      priceToman: 19_800_000,
      availability: 'in_stock',
      description: 'مانیتور ۲۷ اینچ QHD با دقت رنگ مناسب برای گیمینگ و طراحی گرافیک.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'keychron-k2-pro',
      name: 'Keychron K2 Pro Mechanical Wireless',
      brand: 'Keychron',
      category: 'keyboard',
      imageUrl: '',
      specs: { switchType: 'Gateron G Pro Red', wireless: true },
      priceToman: 6_400_000,
      availability: 'in_stock',
      description: 'کیبورد مکانیکال ۷۵٪ بی‌سیم با پشتیبانی از QMK/VIA و کلیدهای Hot-Swap.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'razer-blackwidow-v3-tkl',
      name: 'Razer BlackWidow V3 TKL',
      brand: 'Razer',
      category: 'keyboard',
      imageUrl: '',
      specs: { switchType: 'Razer Green Mechanical', wireless: false },
      priceToman: 5_200_000,
      availability: 'in_stock',
      description: 'کیبورد مکانیکال بدون بخش عددی با شاسی آلومینیومی مقاوم.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'logitech-g-pro-x-superlight-2',
      name: 'Logitech G Pro X Superlight 2',
      brand: 'Logitech',
      category: 'mouse',
      imageUrl: '',
      specs: { dpi: 32000, weightG: 60, wireless: true },
      priceToman: 8_200_000,
      availability: 'in_stock',
      description: 'ماوس فوق‌سبک ۶۰ گرمی مخصوص بازی‌های شوتر اول‌شخص.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
    {
      slug: 'razer-deathadder-v3',
      name: 'Razer DeathAdder V3 Wired',
      brand: 'Razer',
      category: 'mouse',
      imageUrl: '',
      specs: { dpi: 30000, weightG: 59, wireless: false },
      priceToman: 4_500_000,
      availability: 'in_stock',
      description: 'ماوس ارگونومیک سبک با سنسور دقیق Focus Pro 30K.',
      productUrl: '',
      isDemoData: true,
      isActive: true,
    },
  ];

  const insertPart = db.prepare(`
    INSERT INTO parts (slug, name, brand, category, image_url, specs_json, price_toman, availability, description, product_url, is_demo_data, is_active, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const slugToId: Record<string, number> = {};
  for (const p of seedParts) {
    const res = insertPart.run(
      p.slug,
      p.name,
      p.brand,
      p.category,
      p.imageUrl,
      JSON.stringify(p.specs),
      p.priceToman,
      p.availability,
      p.description,
      p.productUrl,
      p.isDemoData ? 1 : 0,
      p.isActive ? 1 : 0,
      now
    );
    slugToId[p.slug] = Number(res.lastInsertRowid);
  }

  // Seed Recommended Systems
  const insertRec = db.prepare(`
    INSERT INTO recommended_systems (slug, title, usage_label, usage_type, image_url, description, target_budget_toman, part_ids_json, is_published, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertRec.run(
    'esports-fhd-starter',
    'سیستم گیمینگ اقتصادی 1080p',
    'گیمینگ و استریم سبک',
    'gaming',
    '/src/assets/images/preset_esports_pc_1796938877087.jpg',
    'پیکربندی متعادل برای اجرای روان بازی‌های رقابتی و AAA در رزولوشن Full HD با گرافیک RTX 4060.',
    52_000_000,
    JSON.stringify({
      cpu: slugToId['intel-core-i5-12400f'],
      motherboard: slugToId['asus-prime-h610m-k-d4'],
      gpu: slugToId['gigabyte-rtx-4060-windforce-8gb'],
      ram: slugToId['corsair-vengeance-lpx-16gb-ddr4'],
      ssd: slugToId['wd-blue-sn580-500gb'],
      psu: slugToId['green-gp550a-eco'],
      case: slugToId['deepcool-macube-110'],
      cooler: slugToId['deepcool-ak400-zero-dark'],
    }),
    now
  );

  insertRec.run(
    'qhd-pro-gaming-am5',
    'سیستم گیمینگ حرفه‌ای 1440p',
    'گیمینگ QHD و آینده‌نگر',
    'gaming',
    '/src/assets/images/hero_gaming_pc_1796938876526.jpg',
    'مبتنی بر پلتفرم DDR5 و سوکت AM5 همراه با کارت RTX 4070 Super و پاور ATX 3.0.',
    95_000_000,
    JSON.stringify({
      cpu: slugToId['amd-ryzen-5-7600'],
      motherboard: slugToId['asus-tuf-b650-plus-wifi'],
      gpu: slugToId['asus-dual-rtx-4070-super-12gb'],
      ram: slugToId['gskill-trident-z5-neo-32gb-ddr5-6000'],
      ssd: slugToId['samsung-990-evo-1tb'],
      psu: slugToId['msi-mag-a750gl-pcie5'],
      case: slugToId['corsair-4000d-airflow'],
      cooler: slugToId['deepcool-ak400-zero-dark'],
    }),
    now
  );

  insertRec.run(
    'creator-4k-workstation',
    'ورک‌استیشن تدوین و رندرینگ 4K',
    'تدوین ویدئو و رندرینگ سه‌بعدی',
    'video_editing',
    '/src/assets/images/preset_workstation_pc_1796938876548.jpg',
    'پردازنده ۲۰ هسته‌ای Core i7-14700K به همراه واترکولر ۳۶۰ و حافظه پرسرعت ۲ ترابایتی.',
    145_000_000,
    JSON.stringify({
      cpu: slugToId['intel-core-i7-14700k'],
      motherboard: slugToId['asus-tuf-z790-plus-wifi'],
      gpu: slugToId['msi-rtx-4080-super-gaming-x-slim'],
      ram: slugToId['corsair-vengeance-32gb-ddr5-5600'],
      ssd: slugToId['kingston-kc3000-2tb'],
      psu: slugToId['asus-tuf-gaming-850w-gold'],
      case: slugToId['lian-li-lancool-216'],
      cooler: slugToId['deepcool-ls720-se-360'],
    }),
    now
  );

  // Seed Game Benchmarks
  const insertGame = db.prepare(`
    INSERT INTO game_benchmarks (slug, title, genre, base_fps_1080p_ultra, cpu_weight, gpu_weight, min_ram_gb, recommended_ram_gb, source_label, confidence)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const games = [
    ['cyberpunk-2077', 'Cyberpunk 2077', 'Action RPG', 78, 0.28, 0.72, 16, 16, 'دیتابیس بنچمارک داخلی pccreate (تنظیمات Ultra بدون RT)', 'بالا'],
    ['counter-strike-2', 'Counter-Strike 2', 'Tactical FPS', 265, 0.48, 0.52, 8, 16, 'دیتابیس بنچمارک داخلی pccreate (1080p High/Ultra)', 'بالا'],
    ['red-dead-redemption-2', 'Red Dead Redemption 2', 'Open World', 92, 0.25, 0.75, 12, 16, 'دیتابیس بنچمارک داخلی pccreate', 'بالا'],
    ['alan-wake-2', 'Alan Wake 2', 'Survival Horror', 56, 0.22, 0.78, 16, 32, 'دیتابیس بنچمارک داخلی pccreate (تنظیمات High/Ultra)', 'متوسط'],
    ['valorant', 'Valorant', 'Competitive FPS', 340, 0.55, 0.45, 8, 16, 'دیتابیس بنچمارک داخلی pccreate', 'بالا'],
    ['forza-horizon-5', 'Forza Horizon 5', 'Racing', 112, 0.26, 0.74, 16, 16, 'دیتابیس بنچمارک داخلی pccreate', 'بالا'],
  ] as const;
  for (const g of games) {
    insertGame.run(...g);
  }

  // Seed Articles
  const insertArticle = db.prepare(`
    INSERT INTO articles (slug, title, category, excerpt, content_html, image_url, author, seo_title, seo_description, read_time_minutes, is_published, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertArticle.run(
    'cpu-motherboard-compatibility-guide',
    'راهنمای جامع سازگاری پردازنده و مادربرد هنگام اسمبل سیستم',
    'راهنمای خرید',
    'چگونه پیش از خرید، سوکت پردازنده، چیپست، نسخه BIOS و پشتیبانی رم مادربرد را بدون خطا بررسی کنیم؟',
    `<p>انتخاب هم‌زمان پردازنده و مادربرد نخستین و حیاتی‌ترین گام در اسمبل کامپیوتر است. حتی اگر سوکت فیزیکی یکسان باشد (مانند LGA1700 برای نسل ۱۲ تا ۱۴ اینتل)، توجه به نسخه بایوس و توان مدار تغذیه (VRM) ضروری است.</p>
     <h3>۱. تطابق دقیق سوکت و چیپست</h3>
     <p>پردازنده‌های سری رایزن ۷۰۰۰ و ۹۰۰۰ روی سوکت AM5 قرار می‌گیرند و منحصراً از حافظه DDR5 پشتیبانی می‌کنند. در مقابل، سوکت LGA1700 بسته به مدل مادربرد ممکن است با DDR4 یا DDR5 عرضه شود.</p>
     <h3>۲. بررسی نسخه BIOS برای نسل‌های جدیدتر</h3>
     <p>اگر روی مادربرد سری ۶۰۰ یا ۷۰۰ پردازنده نسل جدیدتری نصب می‌کنید، وجود قابلیت BIOS Flashback یا اطمینان از آپدیت کارخانه‌ای اهمیت زیادی دارد.</p>`,
    '/src/assets/images/article_cpu_guide_1796938876553.jpg',
    'تیم فنی pccreate',
    'راهنمای سازگاری پردازنده و مادربرد | pccreate.ir',
    'آموزش گام‌به‌گام بررسی سوکت، چیپست و BIOS پیش از خرید پردازنده و مادربرد.',
    6,
    now
  );

  insertArticle.run(
    'how-to-choose-right-psu',
    'چگونه پاور مناسب سیستم خود را انتخاب کنیم؟ از وات واقعی تا ATX 3.0',
    'آموزش تخصصی',
    'محاسبه توان مصرفی سیستم، حاشیه اطمینان ۲۰ تا ۳۰ درصدی و اهمیت کابل‌های PCIe 5.0 در کارت‌های گرافیک جدید.',
    `<p>منبع تغذیه (PSU) قلب تپنده و ضامن سلامت تمام قطعات سیستم است. انتخاب پاور ضعیف‌تر از نیاز واقعی، منجر به خاموشی ناگهانی زیر بار پردازشی یا آسیب به قطعات می‌شود.</p>
     <h3>محاسبه مصرف کل و حاشیه اطمینان</h3>
     <p>بهتر است مجموع مصرف پردازنده و کارت گرافیک به همراه سایر قطعات را حدود ۱.۳ برابر در نظر بگیرید تا پاور در بازه بهینه راندمان (۵۰ تا ۷۵ درصد بار) فعالیت کند.</p>
     <h3>استاندارد ATX 3.0 و کابل 12VHPWR</h3>
     <p>کارت‌های جدید سری RTX 4070 Super و بالاتر از کانکتور ۱۶ پین استفاده می‌کنند. استفاده از پاورهای مجهز به کابل بومی 16-Pin ایمنی اتصال را به شکل محسوسی افزایش می‌دهد.</p>`,
    '/src/assets/images/article_psu_guide_1796938877489.jpg',
    'مهندس علیرضا رضایی',
    'راهنمای انتخاب پاور کامپیوتر و استاندارد ATX 3.0 | pccreate.ir',
    'نحوه محاسبه توان پاور مورد نیاز و شناخت کانکتورهای کارت گرافیک جدید.',
    5,
    now
  );

  insertArticle.run(
    'ddr4-vs-ddr5-buying-guide',
    'مقایسه رم DDR4 و DDR5 در سیستم‌های گیمینگ و رندرینگ',
    'مقایسه و بررسی',
    'آیا هزینه بیشتر برای رم DDR5 در بودجه‌های میانی منطقی است یا DDR4 همچنان ارزش خرید بالاتری دارد؟',
    `<p>با فراگیر شدن پلتفرم‌های جدید، انتخاب بین DDR4 و DDR5 یکی از پرسش‌های همیشگی کاربران است. تفاوت اصلی در پهنای باند، فرکانس کاری و معماری دو کاناله داخلی هر ماژول است.</p>
     <p>در کاربری‌های رندرینگ، شبیه‌سازی و پردازنده‌های جدید AMD AM5، حافظه DDR5 با فرکانس ۶۰۰۰ مگاهرتز و تاخیر CL30 برتری محسوسی ایجاد می‌کند. اما در سیستم‌های اقتصادی، بودجه صرفه‌جویی‌شده روی DDR4 را می‌توان به کارت گرافیک قوی‌تر اختصاص داد.</p>`,
    '/src/assets/images/preset_workstation_pc_1796938876548.jpg',
    'تیم فنی pccreate',
    'تفاوت رم DDR4 و DDR5 برای اسمبل سیستم | pccreate.ir',
    'بررسی تفاوت سرعت، قیمت و ارزش خرید رم DDR4 در برابر DDR5.',
    4,
    now
  );

  insertArticle.run(
    'case-airflow-and-clearance-checklist',
    'چک‌لیست انتخاب کیس: طول کارت گرافیک، ارتفاع کولر و تهویه هوا',
    'اسمبل و نگهداری',
    'اشتباهات رایج در انتخاب کیس که باعث بسته نشدن درب کیس یا افزایش دمای گرافیک می‌شوند.',
    `<p>بسیاری از کاربران هنگام اسمبل اولین سیستم، تنها به ظاهر کیس توجه می‌کنند و ابعاد دقیق میلی‌متری را نادیده می‌گیرند. سه عدد کلیدی در مشخصات هر کیس باید بررسی شوند: حداکثر طول کارت گرافیک، حداکثر ارتفاع خنک‌کننده بادی و پشتیبانی از رادیاتور.</p>
     <p>در اسمبل آنلاین pccreate.ir تمام این ابعاد به‌صورت خودکار با قطعات انتخابی شما تطبیق داده می‌شوند.</p>`,
    '/src/assets/images/preset_esports_pc_1796938877087.jpg',
    'نگار محمدی',
    'راهنمای اندازه و تهویه کیس کامپیوتر | pccreate.ir',
    'بررسی طول کارت گرافیک، فرم‌فکتور مادربرد و ارتفاع خنک‌کننده در انتخاب کیس.',
    5,
    now
  );

  logActivity('سیستم', 'راه‌اندازی اولیه دیتابیس قطعات، بنچمارک‌ها و مقالات pccreate.ir');
}

seedDatabaseIfEmpty();
