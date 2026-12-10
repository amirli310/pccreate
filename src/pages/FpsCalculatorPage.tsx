import React, { useEffect, useMemo, useState } from 'react';
import { Gauge, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { GameBenchmark } from '../types/hardware';
import { calculateFps } from '../utils/hardwareEngine';
import { Breadcrumb } from '../components/SharedUI';

export const FpsCalculatorPage: React.FC = () => {
  const { parts, builderSelection } = useApp();
  const [games, setGames] = useState<GameBenchmark[]>([]);

  const cpus = useMemo(() => parts.filter((p) => p.category === 'cpu'), [parts]);
  const gpus = useMemo(() => parts.filter((p) => p.category === 'gpu'), [parts]);

  const [cpuId, setCpuId] = useState<number | ''>('');
  const [gpuId, setGpuId] = useState<number | ''>('');
  const [ramGb, setRamGb] = useState<number>(16);
  const [gameId, setGameId] = useState<number | ''>('');
  const [resolution, setResolution] = useState<'1080p' | '1440p' | '4K'>('1080p');
  const [quality, setQuality] = useState<'Medium' | 'High' | 'Ultra'>('Ultra');

  useEffect(() => {
    fetch('/api/benchmarks')
      .then((r) => (r.ok ? r.json() : { games: [] }))
      .then((data: { games: GameBenchmark[] }) => {
        setGames(data.games || []);
        if (data.games?.length && !gameId) setGameId(data.games[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!cpuId && cpus.length) {
      setCpuId(builderSelection.cpu?.id ?? cpus[1]?.id ?? cpus[0].id);
    }
    if (!gpuId && gpus.length) {
      setGpuId(builderSelection.gpu?.id ?? gpus[2]?.id ?? gpus[0].id);
    }
    if (builderSelection.ram?.specs.capacityGb) {
      setRamGb(builderSelection.ram.specs.capacityGb);
    }
  }, [cpus, gpus, builderSelection]);

  const selectedCpu = cpus.find((c) => c.id === cpuId) ?? null;
  const selectedGpu = gpus.find((g) => g.id === gpuId) ?? null;
  const selectedGame = games.find((g) => g.id === gameId) ?? null;

  const fpsReport = useMemo(
    () =>
      calculateFps({
        cpu: selectedCpu,
        gpu: selectedGpu,
        ramGb,
        game: selectedGame,
        resolution,
        quality,
      }),
    [selectedCpu, selectedGpu, ramGb, selectedGame, resolution, quality]
  );

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'بررسی عملکرد بازی‌ها (FPS)' }]} />

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202938] dark:text-white">
          تخمین عملکرد بازی‌ها و تحلیل گلوگاه (FPS Calculator)
        </h1>
        <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
          تخمین فریم‌ریت بر اساس داده‌های بنچمارک ثبت‌شده و میزان تطابق پردازنده، کارت گرافیک و رم
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6 space-y-4">
          <h2 className="text-base font-bold pb-3 border-b border-[#E4E9F1] dark:border-[#263142]">
            مشخصات سخت‌افزار و بازی
          </h2>

          <div>
            <label htmlFor="fps-cpu" className="block text-xs font-semibold mb-1.5">پردازنده (CPU)</label>
            <select
              id="fps-cpu"
              value={cpuId}
              onChange={(e) => setCpuId(Number(e.target.value) || '')}
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs"
            >
              <option value="">انتخاب کنید...</option>
              {cpus.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fps-gpu" className="block text-xs font-semibold mb-1.5">کارت گرافیک (GPU)</label>
            <select
              id="fps-gpu"
              value={gpuId}
              onChange={(e) => setGpuId(Number(e.target.value) || '')}
              className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs"
            >
              <option value="">انتخاب کنید...</option>
              {gpus.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fps-ram" className="block text-xs font-semibold mb-1.5">میزان رم (RAM)</label>
              <select
                id="fps-ram"
                value={ramGb}
                onChange={(e) => setRamGb(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs font-mono-tech"
              >
                <option value={8}>8 GB</option>
                <option value={16}>16 GB</option>
                <option value={32}>32 GB</option>
                <option value={64}>64 GB</option>
              </select>
            </div>
            <div>
              <label htmlFor="fps-game" className="block text-xs font-semibold mb-1.5">انتخاب بازی</label>
              <select
                id="fps-game"
                value={gameId}
                onChange={(e) => setGameId(Number(e.target.value) || '')}
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fps-res" className="block text-xs font-semibold mb-1.5">رزولوشن</label>
              <select
                id="fps-res"
                value={resolution}
                onChange={(e) => setResolution(e.target.value as '1080p' | '1440p' | '4K')}
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs font-mono-tech"
              >
                <option value="1080p">1080p</option>
                <option value="1440p">1440p</option>
                <option value="4K">4K</option>
              </select>
            </div>
            <div>
              <label htmlFor="fps-quality" className="block text-xs font-semibold mb-1.5">تنظیمات گرافیکی</label>
              <select
                id="fps-quality"
                value={quality}
                onChange={(e) => setQuality(e.target.value as 'Medium' | 'High' | 'Ultra')}
                className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-[#F5F7FB] dark:bg-[#0F141C] px-3 py-2.5 text-xs font-mono-tech"
              >
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Ultra">Ultra</option>
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E4E9F1] dark:border-[#263142]">
              <div className="flex items-center gap-2 text-base font-bold">
                <Gauge className="w-5 h-5 text-[#277CEA]" />
                <span>خروجی تخمینی عملکرد</span>
              </div>
              <span className="text-xs text-[#7A8595]">
                میزان اطمینان داده: <strong className="text-[#202938] dark:text-white">{fpsReport.confidence}</strong>
              </span>
            </div>

            {fpsReport.canEstimate ? (
              <>
                <div className="grid grid-cols-2 gap-4 py-6 border-b border-[#E4E9F1] dark:border-[#263142]">
                  <div className="rounded-xl bg-[#F5F7FB] dark:bg-[#0F141C] p-5">
                    <div className="text-xs text-[#7A8595]">میانگین FPS تخمینی</div>
                    <div className="mt-2 text-3xl font-extrabold font-mono-tech text-[#277CEA]">
                      ~{fpsReport.estimatedAvgFps} FPS
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F5F7FB] dark:bg-[#0F141C] p-5">
                    <div className="text-xs text-[#7A8595]">حداقل FPS تخمینی (1% Low)</div>
                    <div className="mt-2 text-3xl font-extrabold font-mono-tech text-[#202938] dark:text-white">
                      ~{fpsReport.estimatedMinFps} FPS
                    </div>
                  </div>
                </div>

                <div className="py-5 space-y-3">
                  <div className="text-sm font-bold">تحلیل محدودیت سخت‌افزار</div>
                  <p className="text-sm leading-7 text-[#3B3D40] dark:text-slate-300">
                    {fpsReport.bottleneckText}
                  </p>
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-sm text-[#7A8595]">
                {fpsReport.bottleneckText}
              </div>
            )}

            <div className="mt-2 rounded-xl bg-[#F5F7FB] dark:bg-[#0F141C] p-4 text-xs leading-6 text-[#7A8595] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#202938] dark:text-slate-200">
                <Info className="w-4 h-4 text-[#277CEA]" />
                <span>منبع داده: {fpsReport.dataSource}</span>
              </div>
              <p>{fpsReport.disclaimer}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
