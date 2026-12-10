export type PartCategory =
  | 'cpu'
  | 'motherboard'
  | 'gpu'
  | 'ram'
  | 'ssd'
  | 'hdd'
  | 'psu'
  | 'case'
  | 'cooler'
  | 'monitor'
  | 'keyboard'
  | 'mouse';

export type AvailabilityStatus = 'in_stock' | 'limited' | 'out_of_stock';

export interface PartSpecs {
  // CPU
  socket?: string;
  cores?: number;
  threads?: number;
  baseClockGhz?: number;
  boostClockGhz?: number;
  tdpW?: number;
  architecture?: string;
  supportedMemory?: string[]; // e.g. ['DDR4', 'DDR5']
  integratedGraphics?: string;
  generationTag?: string; // e.g. 'intel-14', 'ryzen-7000'

  // GPU
  vramGb?: number;
  vramType?: string;
  lengthMm?: number;
  interface?: string; // PCIe 4.0 x16, NVMe M.2, SATA 2.5", SATA 3.5"
  powerConnector?: 'none' | '1x8pin' | '2x8pin' | '16pin-12vhpwr';

  // Motherboard
  chipset?: string;
  formFactor?: 'ATX' | 'Micro-ATX' | 'Mini-ITX' | 'E-ATX';
  ramType?: 'DDR4' | 'DDR5';
  ramSlots?: number;
  maxRamGb?: number;
  m2Slots?: number;
  sataPorts?: number;
  portsSummary?: string;
  biosUpdateGenerations?: string[]; // generations requiring BIOS check

  // RAM
  capacityGb?: number;
  modulesCount?: number;
  speedMhz?: number;
  clLatency?: number;

  // Storage (SSD / HDD)
  readMbS?: number;
  writeMbS?: number;
  rpm?: number;

  // PSU
  wattage?: number;
  efficiency?: string;
  modular?: string;
  eps8PinCount?: number;
  pcie8PinCount?: number;
  pcie16PinCount?: number;
  sataConnectors?: number;

  // Case
  supportedFormFactors?: Array<'ATX' | 'Micro-ATX' | 'Mini-ITX' | 'E-ATX'>;
  maxGpuLengthMm?: number;
  maxCoolerHeightMm?: number;
  maxRadiatorMm?: number;
  includedFans?: number;

  // Cooler
  coolerType?: 'Air' | 'AIO';
  heightMm?: number;
  radiatorMm?: number;
  supportedSockets?: string[];
  maxTdpW?: number;

  // Peripherals
  sizeInch?: number;
  resolution?: string;
  refreshRateHz?: number;
  panelType?: string;
  switchType?: string;
  wireless?: boolean;
  dpi?: number;
  weightG?: number;

  // Normalized internal benchmark score (0-100) for CPU/GPU estimation
  perfScore?: number;
}

export interface HardwarePart {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: PartCategory;
  imageUrl: string;
  specs: PartSpecs;
  priceToman: number;
  availability: AvailabilityStatus;
  description: string;
  productUrl: string;
  isDemoData: boolean;
  isActive: boolean;
  updatedAt: string;
}

export type BuildSelection = Partial<Record<PartCategory, HardwarePart | null>>;

export type CompatibilityStatus =
  | 'سازگار'
  | 'ناسازگار'
  | 'نیازمند بررسی'
  | 'اطلاعات ناکافی';

export interface CompatibilityIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  status: CompatibilityStatus;
  categories: PartCategory[];
  title: string;
  explanation: string;
  suggestion: string;
  replacements: HardwarePart[];
}

export interface CompatibilityReport {
  overallStatus: CompatibilityStatus;
  checkedRulesCount: number;
  issues: CompatibilityIssue[];
  passedChecks: string[];
  summary: string;
}

export interface PowerReport {
  cpuWatts: number;
  gpuWatts: number;
  otherWatts: number;
  totalEstimatedWatts: number;
  recommendedPsuWatts: number;
  selectedPsuWatts: number | null;
  headroomWatts: number | null;
  headroomPercent: number | null;
  hasMissingData: boolean;
  notes: string[];
}

export interface GameBenchmark {
  id: number;
  slug: string;
  title: string;
  genre: string;
  baseFps1080pUltra: number;
  cpuWeight: number; // 0.2 - 0.5
  gpuWeight: number; // 0.5 - 0.8
  minRamGb: number;
  recommendedRamGb: number;
  sourceLabel: string;
  confidence: 'بالا' | 'متوسط';
}

export interface FpsReport {
  canEstimate: boolean;
  estimatedAvgFps: number | null;
  estimatedMinFps: number | null;
  bottleneck: 'balanced' | 'cpu_bound' | 'gpu_bound' | 'ram_bound' | 'insufficient_data';
  bottleneckText: string;
  confidence: 'بالا' | 'متوسط' | 'محدود';
  dataSource: string;
  disclaimer: string;
}

export type UsageType =
  | 'gaming'
  | 'graphic_design'
  | 'video_editing'
  | 'programming'
  | 'general'
  | 'rendering';

export interface RecommendationOption {
  tierTitle: string;
  tierDescription: string;
  parts: BuildSelection;
  totalPrice: number;
  estimatedWatts: number;
  compatibilityStatus: CompatibilityStatus;
  reasons: Array<{ category: PartCategory; partName: string; reason: string }>;
}

export interface RecommendedSystem {
  id: number;
  slug: string;
  title: string;
  usageLabel: string;
  usageType: UsageType;
  imageUrl: string;
  description: string;
  targetBudgetToman: number;
  partIds: Partial<Record<PartCategory, number>>;
  parts?: BuildSelection;
  totalPrice?: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface Article {
  id: number;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  contentHtml: string;
  imageUrl: string;
  author: string;
  seoTitle: string;
  seoDescription: string;
  readTimeMinutes: number;
  isPublished: boolean;
  publishedAt: string;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  isBlocked: boolean;
  createdAt: string;
}

export interface SavedBuild {
  id: number;
  shareCode: string;
  userId: number | null;
  title: string;
  notes: string;
  partIds: Partial<Record<PartCategory, number>>;
  totalPrice: number;
  compatibilityStatus: CompatibilityStatus;
  createdAt: string;
}

export interface SiteSettings {
  siteName: string;
  primaryColor: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  telegramUrl: string;
  instagramUrl: string;
  githubUrl: string;
  seoTitle: string;
  seoDescription: string;
  toolsEnabled: {
    builder: boolean;
    compatibility: boolean;
    recommendation: boolean;
    compare: boolean;
    powerCalculator: boolean;
    fpsCalculator: boolean;
  };
}
