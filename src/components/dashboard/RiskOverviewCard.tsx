"use client";

import { useState } from "react";
import type { RiskScoreDto } from "@/types/dashboard-metrics";

interface Props {
  riskScore?: RiskScoreDto | null;
  data?: RiskScoreDto | null;
  isLoading?: boolean;
}

const DEFAULT_RISK_SCORE: RiskScoreDto = {
  id: 0,
  overall_score: 9,
  risk_level: "Medium",
  api_updated_at: null,
  record_date: null,
  breakdown: {
    low: 14,
    medium: 34,
    high: 31,
    severe: 21,
    total: 100,
  },
};

function getRiskNeedleAngle(score: number | null): number {
  if (score === null || Number.isNaN(score) || !Number.isFinite(score)) return 0;
  // Score range 1-25 -> angle -90 to 90 degrees
  const clamped = Math.max(1, Math.min(25, score));
  return -90 + ((clamped - 1) / 24) * 180;
}

export default function RiskOverviewCard({ riskScore, data, isLoading }: Props) {
  const resolvedRiskScore = riskScore !== undefined ? riskScore : data;
  const activeRiskScore = resolvedRiskScore === undefined ? DEFAULT_RISK_SCORE : resolvedRiskScore;

  const score = activeRiskScore?.overall_score ?? null;
  const level = activeRiskScore?.risk_level ?? null;
  const breakdown = activeRiskScore?.breakdown ?? null;

  const needleAngle = getRiskNeedleAngle(score);

  const rawTotal = breakdown
    ? (breakdown.low + breakdown.medium + breakdown.high + breakdown.severe)
    : 100;
  const safeTotal = rawTotal || 1;

  const lowPct = breakdown ? Math.round((breakdown.low / safeTotal) * 100) : 0;
  const medPct = breakdown ? Math.round((breakdown.medium / safeTotal) * 100) : 0;
  const highPct = breakdown ? Math.round((breakdown.high / safeTotal) * 100) : 0;
  const severePct = breakdown ? Math.round((breakdown.severe / safeTotal) * 100) : 0;

  // Donut offsets (cumulative)
  const highOffset = 0;
  const lowOffset = -(highPct);
  const medOffset = -(highPct + lowPct);
  const sevOffset = -(highPct + lowPct + medPct);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 col-span-1 md:col-span-2 lg:col-span-1 flex flex-col justify-between">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-bold text-gray-900 text-xl">Risk Overview</h3>
        <button className="p-1.5 border border-gray-200 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors" aria-label="More">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Level label */}
      {level && (
        <div className="text-center mb-4 text-sm font-semibold text-gray-900">
          <span className="text-gray-600 font-normal">Risk Level: </span>
          {level}
        </div>
      )}

      {/* Charts Area */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <div className="animate-pulse bg-gray-100 rounded w-full h-32" />
        </div>
      ) : (
        <div className="flex flex-col 2xl:flex-row justify-center items-center gap-6 mt-6 w-full">
          {/* Gauge Chart */}
          <div className="flex flex-col items-center w-full max-w-[210px] shrink-0">
            <div className="text-sm font-semibold text-gray-700 mb-4">Level</div>
            <div className="relative w-full h-[120px] px-2 flex items-center justify-center">
              <svg viewBox="0 0 100 62" className="w-full h-full overflow-visible">
                {/* Inner background track */}
                <path d="M 20 44 A 30 30 0 0 1 80 44" fill="#f9fafb" />

                {/* 4 Colored Arc Segments */}
                <path d="M 10 44 A 40 40 0 0 1 90 44" fill="none" stroke="#16a34a" strokeWidth="20" strokeDasharray="31.415 125.66" strokeDashoffset="0" />
                <path d="M 10 44 A 40 40 0 0 1 90 44" fill="none" stroke="#f59e0b" strokeWidth="20" strokeDasharray="31.415 125.66" strokeDashoffset="-31.415" />
                <path d="M 10 44 A 40 40 0 0 1 90 44" fill="none" stroke="#f05252" strokeWidth="20" strokeDasharray="31.415 125.66" strokeDashoffset="-62.83" />
                <path d="M 10 44 A 40 40 0 0 1 90 44" fill="none" stroke="#dc2626" strokeWidth="20" strokeDasharray="31.415 125.66" strokeDashoffset="-94.245" />

                {/* Radial Threshold Tick Marks (1, 7, 13, 19, 25) */}
                <line x1="10" y1="44" x2="30" y2="44" stroke="#ffffff" strokeWidth="1.5" />
                <line x1="21.72" y1="15.72" x2="35.86" y2="29.86" stroke="#ffffff" strokeWidth="1.5" />
                <line x1="50" y1="4" x2="50" y2="24" stroke="#ffffff" strokeWidth="1.5" />
                <line x1="78.28" y1="15.72" x2="64.14" y2="29.86" stroke="#ffffff" strokeWidth="1.5" />
                <line x1="90" y1="44" x2="70" y2="44" stroke="#ffffff" strokeWidth="1.5" />

                {/* Rotating Needle */}
                <g transform={`rotate(${needleAngle}, 50, 44)`}>
                  <polygon points="48,44 52,44 50,16" fill="#111827" />
                </g>

                {/* Pivot Hub */}
                <circle cx="50" cy="44" r="4.5" fill="#111827" />
                <circle cx="50" cy="44" r="2" fill="#ffffff" />

                {/* Score display text */}
                {score !== null && (
                  <text x="50" y="58" fontSize="13" fill="#111827" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">
                    {Math.round(score)}
                  </text>
                )}
              </svg>
              <span className="absolute -left-1 bottom-1 text-xs font-semibold text-gray-700">Low</span>
              <span className="absolute top-0 left-4 text-xs font-semibold text-gray-700">Medium</span>
              <span className="absolute top-0 right-4 text-xs font-semibold text-gray-700">High</span>
              <span className="absolute -right-1 bottom-1 text-xs font-semibold text-gray-700">Severe</span>
            </div>
            <div className="flex justify-between w-full px-6 text-xs font-semibold text-gray-500 mt-2 mb-3">
              <span>1</span>
              <span>25</span>
            </div>
            <a href="#" className="text-xs text-gray-500 hover:text-purple-700 transition-colors whitespace-nowrap">
              How is risk calculated?
            </a>
          </div>

          {/* Donut Breakdown */}
          <div className="flex flex-col items-center w-full max-w-[200px] shrink-0">
            <div className="text-sm font-semibold text-gray-700 mb-4">Breakdown</div>
            <div className="relative w-36 h-36">
              <svg viewBox="0 0 42 42" className="w-full h-full overflow-visible">
                <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#f3f4f6" strokeWidth="9" />
                {highPct > 0 && (
                  <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#f05252" strokeWidth="9" strokeDasharray={`${highPct} 100`} strokeDashoffset={highOffset} />
                )}
                {lowPct > 0 && (
                  <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#16a34a" strokeWidth="9" strokeDasharray={`${lowPct} 100`} strokeDashoffset={lowOffset} />
                )}
                {medPct > 0 && (
                  <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#f59e0b" strokeWidth="9" strokeDasharray={`${medPct} 100`} strokeDashoffset={medOffset} />
                )}
                {severePct > 0 && (
                  <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#dc2626" strokeWidth="9" strokeDasharray={`${severePct} 100`} strokeDashoffset={sevOffset} />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xs font-bold text-gray-800">
                  {rawTotal > 0 ? `${rawTotal}` : "0"}
                </span>
                <span className="text-[10px] text-gray-500">Risks</span>
              </div>
            </div>

            {/* Legend */}
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-gray-700 w-full px-2">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a] inline-block shrink-0" />
                <span>Low {lowPct}%</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] inline-block shrink-0" />
                <span>Medium {medPct}%</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f05252] inline-block shrink-0" />
                <span>High {highPct}%</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626] inline-block shrink-0" />
                <span>Severe {severePct}%</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
