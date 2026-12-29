import React, { useMemo } from 'react';
import { BarChart3, ShieldCheck } from 'lucide-react';

const STATUS_META = [
  { key: 'Healthy', label: 'Healthy', color: '#10b981', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { key: 'Suspected Disease', label: 'Disease', color: '#f59e0b', pill: 'bg-amber-50 text-amber-800 border-amber-200' },
  { key: 'Pest Damage', label: 'Pest Damage', color: '#f97316', pill: 'bg-orange-50 text-orange-800 border-orange-200' },
  { key: 'Nutrient Deficiency', label: 'Deficiency', color: '#8b5cf6', pill: 'bg-purple-50 text-purple-800 border-purple-200' },
  { key: 'Other', label: 'Invalid / Other', color: '#9ca3af', pill: 'bg-gray-50 text-gray-700 border-gray-200' },
];

export const CropAnalyticsCard = ({ scans = [] }) => {
  const stats = useMemo(() => {
    const counts = {
      Healthy: 0,
      'Suspected Disease': 0,
      'Pest Damage': 0,
      'Nutrient Deficiency': 0,
      Other: 0,
    };
    const cropCounts = {};
    let datasetVerified = 0;

    for (const s of scans) {
      if (s.healthStatus in counts) {
        counts[s.healthStatus] += 1;
      } else {
        counts.Other += 1;
      }

      if (s.datasetMatch?.matched) datasetVerified += 1;

      if (s.healthStatus !== 'Inconclusive' && s.healthStatus !== 'Unsupported Crop') {
        const cropLabel = (s.cropKey || s.crop?.name || 'Other').toString();
        const pretty =
          cropLabel.length <= 12
            ? cropLabel.charAt(0).toUpperCase() + cropLabel.slice(1)
            : cropLabel;
        cropCounts[pretty] = (cropCounts[pretty] || 0) + 1;
      }
    }

    const topCrops = Object.entries(cropCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const maxCropCount = topCrops[0]?.[1] || 1;

    return {
      total: scans.length,
      counts,
      topCrops,
      maxCropCount,
      datasetVerified,
    };
  }, [scans]);

  if (stats.total === 0) return null;

  // Build SVG donut ring segments
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = STATUS_META.map((meta) => {
    const value = stats.counts[meta.key] || 0;
    const frac = stats.total > 0 ? value / stats.total : 0;
    const dash = frac * circumference;
    const seg = { ...meta, value, dash, offset };
    offset += dash;
    return seg;
  }).filter((seg) => seg.value > 0);

  return (
    <div className="bg-white rounded-3xl p-6 border border-agri-100 shadow-card space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-agri-dark flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-agri-600" />
          <span>Crop Health Analytics</span>
        </h3>
        {stats.datasetVerified > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
            <ShieldCheck className="w-3 h-3" />
            <span>{stats.datasetVerified} Dataset Matched</span>
          </span>
        )}
      </div>

      {/* Donut + Legend */}
      <div className="flex items-center gap-5">
        <div className="relative w-24 h-24 flex-shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="14" />
            {segments.map((seg) => (
              <circle
                key={seg.key}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                strokeDashoffset={-seg.offset}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-black text-agri-dark leading-none">{stats.total}</span>
            <span className="text-[9px] font-semibold text-gray-400 uppercase mt-0.5">Scans</span>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-2 gap-1.5">
          {STATUS_META.filter((m) => stats.counts[m.key] > 0).map((m) => (
            <div
              key={m.key}
              className={`px-2 py-1 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-1 ${m.pill}`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: m.color }} />
                <span className="truncate">{m.label}</span>
              </span>
              <span className="font-bold">{stats.counts[m.key]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Top Scanned Crops */}
      {stats.topCrops.length > 0 && (
        <div className="pt-4 border-t border-gray-100 space-y-2.5">
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            Most Scanned Crops
          </div>
          {stats.topCrops.map(([name, count]) => (
            <div key={name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-agri-900">{name}</span>
                <span className="text-gray-500 font-medium">{count} {count === 1 ? 'scan' : 'scans'}</span>
              </div>
              <div className="w-full h-2 bg-agri-50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-agri-500 to-emerald-500 rounded-full transition-all"
                  style={{ width: `${Math.round((count / stats.maxCropCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
