import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFps,
  calculatePower,
  checkCompatibility,
  generateRecommendations,
} from './hardwareEngine';
import { normalizePersian } from './persian';
import type { GameBenchmark, HardwarePart } from '../types/hardware';

const sampleCpuIntel: HardwarePart = {
  id: 1,
  slug: 'i5-14400f',
  name: 'Intel Core i5-14400F',
  brand: 'Intel',
  category: 'cpu',
  imageUrl: '',
  specs: {
    socket: 'LGA1700',
    cores: 10,
    threads: 16,
    tdpW: 65,
    supportedMemory: ['DDR4', 'DDR5'],
    generationTag: 'intel-14',
    perfScore: 68,
  },
  priceToman: 12_500_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const sampleMbAm5: HardwarePart = {
  id: 2,
  slug: 'b650-am5',
  name: 'ASUS TUF B650M-PLUS',
  brand: 'ASUS',
  category: 'motherboard',
  imageUrl: '',
  specs: {
    socket: 'AM5',
    chipset: 'B650',
    formFactor: 'Micro-ATX',
    ramType: 'DDR5',
    ramSlots: 4,
    maxRamGb: 128,
    m2Slots: 2,
    sataPorts: 4,
  },
  priceToman: 13_000_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const sampleMbLga1700: HardwarePart = {
  id: 3,
  slug: 'b760-lga1700',
  name: 'MSI PRO B760M-A DDR5',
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
    biosUpdateGenerations: ['intel-14'],
  },
  priceToman: 11_000_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const sampleRamDdr4: HardwarePart = {
  id: 4,
  slug: 'ram-ddr4-16',
  name: 'Corsair Vengeance 16GB DDR4',
  brand: 'Corsair',
  category: 'ram',
  imageUrl: '',
  specs: { ramType: 'DDR4', capacityGb: 16, modulesCount: 2, speedMhz: 3200 },
  priceToman: 3_200_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const sampleRamDdr5: HardwarePart = {
  id: 5,
  slug: 'ram-ddr5-32',
  name: 'G.Skill Ripjaws S5 32GB DDR5',
  brand: 'G.Skill',
  category: 'ram',
  imageUrl: '',
  specs: { ramType: 'DDR5', capacityGb: 32, modulesCount: 2, speedMhz: 6000 },
  priceToman: 7_500_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const sampleGpu: HardwarePart = {
  id: 6,
  slug: 'rtx-4070-super',
  name: 'ASUS Dual RTX 4070 Super',
  brand: 'ASUS',
  category: 'gpu',
  imageUrl: '',
  specs: {
    vramGb: 12,
    tdpW: 220,
    lengthMm: 267,
    powerConnector: '16pin-12vhpwr',
    perfScore: 80,
  },
  priceToman: 41_000_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const sampleCaseSmall: HardwarePart = {
  id: 7,
  slug: 'case-compact',
  name: 'DeepCool MACUBE 110',
  brand: 'DeepCool',
  category: 'case',
  imageUrl: '',
  specs: {
    supportedFormFactors: ['Micro-ATX', 'Mini-ITX'],
    maxGpuLengthMm: 320,
    maxCoolerHeightMm: 165,
    includedFans: 1,
  },
  priceToman: 3_800_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const samplePsu750: HardwarePart = {
  id: 8,
  slug: 'psu-750-atx3',
  name: 'MSI MAG A750GL PCIe5',
  brand: 'MSI',
  category: 'psu',
  imageUrl: '',
  specs: {
    wattage: 750,
    efficiency: '80+ Gold',
    pcie16PinCount: 1,
    pcie8PinCount: 4,
  },
  priceToman: 6_800_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

const sampleSsd: HardwarePart = {
  id: 9,
  slug: 'ssd-1tb',
  name: 'Samsung 990 EVO 1TB',
  brand: 'Samsung',
  category: 'ssd',
  imageUrl: '',
  specs: { interface: 'NVMe M.2', capacityGb: 1000 },
  priceToman: 5_800_000,
  availability: 'in_stock',
  description: '',
  productUrl: '',
  isDemoData: true,
  isActive: true,
  updatedAt: '2026-01-01',
};

test('detects socket mismatch as ناسازگار and suggests compatible motherboard', () => {
  const report = checkCompatibility(
    { cpu: sampleCpuIntel, motherboard: sampleMbAm5 },
    [sampleCpuIntel, sampleMbAm5, sampleMbLga1700]
  );
  assert.equal(report.overallStatus, 'ناسازگار');
  assert.ok(report.issues.some((i) => i.id === 'socket-mismatch'));
  const socketIssue = report.issues.find((i) => i.id === 'socket-mismatch');
  assert.equal(socketIssue?.replacements[0]?.id, sampleMbLga1700.id);
});

test('detects DDR4 RAM on DDR5 motherboard as ناسازگار', () => {
  const report = checkCompatibility(
    { motherboard: sampleMbLga1700, ram: sampleRamDdr4 },
    [sampleRamDdr4, sampleRamDdr5]
  );
  assert.equal(report.overallStatus, 'ناسازگار');
  assert.ok(report.issues.some((i) => i.id === 'ram-type-mismatch'));
});

test('flags BIOS review when 14th gen CPU pairs with B760 motherboard', () => {
  const report = checkCompatibility({
    cpu: sampleCpuIntel,
    motherboard: sampleMbLga1700,
    ram: sampleRamDdr5,
    gpu: sampleGpu,
    psu: samplePsu750,
    case: sampleCaseSmall,
    ssd: sampleSsd,
  });
  assert.equal(report.overallStatus, 'نیازمند بررسی');
  assert.ok(report.issues.some((i) => i.id === 'bios-update-needed'));
});

test('reports اطلاعات ناکافی when socket data is missing instead of false compatibility', () => {
  const brokenCpu: HardwarePart = {
    ...sampleCpuIntel,
    id: 99,
    specs: { cores: 6 },
  };
  const report = checkCompatibility({ cpu: brokenCpu, motherboard: sampleMbLga1700 });
  assert.equal(report.overallStatus, 'اطلاعات ناکافی');
});

test('calculates power draw and headroom accurately', () => {
  const power = calculatePower({
    cpu: sampleCpuIntel,
    gpu: sampleGpu,
    motherboard: sampleMbLga1700,
    ram: sampleRamDdr5,
    ssd: sampleSsd,
    psu: samplePsu750,
    case: sampleCaseSmall,
  });
  assert.ok(power.totalEstimatedWatts > 300);
  assert.ok(power.recommendedPsuWatts >= 450);
  assert.equal(power.selectedPsuWatts, 750);
  assert.ok((power.headroomPercent ?? 0) > 35);
});

test('estimates FPS deterministically from game benchmark data', () => {
  const game: GameBenchmark = {
    id: 1,
    slug: 'cyberpunk-2077',
    title: 'Cyberpunk 2077',
    genre: 'Action RPG',
    baseFps1080pUltra: 78,
    cpuWeight: 0.3,
    gpuWeight: 0.7,
    minRamGb: 16,
    recommendedRamGb: 16,
    sourceLabel: 'دیتابیس بنچمارک داخلی pccreate',
    confidence: 'بالا',
  };
  const fps1080 = calculateFps({
    cpu: sampleCpuIntel,
    gpu: sampleGpu,
    ramGb: 32,
    game,
    resolution: '1080p',
    quality: 'Ultra',
  });
  const fps4k = calculateFps({
    cpu: sampleCpuIntel,
    gpu: sampleGpu,
    ramGb: 32,
    game,
    resolution: '4K',
    quality: 'Ultra',
  });
  assert.equal(fps1080.canEstimate, true);
  assert.ok((fps1080.estimatedAvgFps ?? 0) > (fps4k.estimatedAvgFps ?? 0));
});

test('generates valid compatible recommendations within budget neighborhood', () => {
  const options = generateRecommendations({
    budgetToman: 85_000_000,
    usage: 'gaming',
    resolution: '1440p',
    upgradeable: true,
    priority: 'gpu',
    parts: [
      sampleCpuIntel,
      sampleMbLga1700,
      sampleRamDdr5,
      sampleGpu,
      sampleCaseSmall,
      samplePsu750,
      sampleSsd,
    ],
  });
  assert.ok(options.length >= 1);
  assert.notEqual(options[0].compatibilityStatus, 'ناسازگار');
});

test('normalizes Arabic Yeh/Kaf and Persian digits in search queries', () => {
  assert.equal(normalizePersian('كارت گرافيك ۴۰۷۰'), 'کارت گرافیک 4070');
});
