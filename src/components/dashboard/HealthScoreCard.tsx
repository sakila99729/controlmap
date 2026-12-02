"use client";

import { useState } from "react";
import type { ComplianceScoreDto } from "@/types/dashboard-metrics";

interface Props {
  complianceScore?: ComplianceScoreDto | null;
  data?: ComplianceScoreDto | null;
  isLoading?: boolean;
}

const DEFAULT_FALLBACK: ComplianceScoreDto = {
  id: 0,
  overall_score: 0.1,
  score_label: "Critical",
  api_updated_at: null,
  record_date: null,
  trend: {
    last_30_days: 0,
    last_60_days: 0,
    last_90_days: 0,
  },
};

function getScoreLabel(score: number | null): string {
  if (score === null || score === undefined) return "Unknown";
  const normalized = score > 10 ? score / 10 : score;
  if (normalized <= 3) return "Critical";
  if (normalized <= 5) return "Poor";
  if (normalized <= 7) return "Fair";
  if (normalized <= 9) return "Good";
  return "Excellent";
}

function getScoreColorTokens(score: number | null): {
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
} {
  if (score === null || score === undefined) {
    return {
      cardBg: "bg-gray-50",
      cardBorder: "border-gray-200",
      badgeBg: "bg-gray-100",
      badgeText: "text-gray-700",
      badgeBorder: "border-gray-300",
    };
  }
  const normalized = score > 10 ? score / 10 : score;
  if (normalized <= 3) {
    return {
      cardBg: "bg-red-50",
      cardBorder: "border-red-200",
      badgeBg: "bg-red-100",
      badgeText: "text-red-700",
      badgeBorder: "border-red-200",
    };
  }
  if (normalized <= 7) {
    return {
      cardBg: "bg-yellow-50",
      cardBorder: "border-yellow-200",
      badgeBg: "bg-yellow-100",
      badgeText: "text-yellow-700",
      badgeBorder: "border-yellow-200",
    };
  }
  return {
    cardBg: "bg-green-50",
    cardBorder: "border-green-200",
    badgeBg: "bg-green-100",
    badgeText: "text-green-700",
    badgeBorder: "border-green-200",
  };
}

function formatTrendValue(val: number | null): { text: string; positive: boolean | null } {
  if (val === null || val === undefined || val === 0) return { text: "No Changes", positive: null };
  return { text: `${val > 0 ? "+" : ""}${val}%`, positive: val > 0 };
}

function TrendPill({
  trend,
  days,
}: {
  trend: { text: string; positive: boolean | null };
  days: number;
}) {
  let badgeStyle = "bg-gray-50 text-gray-700 border-gray-200";
  if (trend.positive === true) {
    badgeStyle = "bg-green-50 text-green-700 border-green-200";
  } else if (trend.positive === false) {
    badgeStyle = "bg-red-50 text-red-700 border-red-200";
  }

  return (
    <div className="flex flex-col items-center justify-center gap-1.5">
      <div
        className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border min-h-[26px] ${badgeStyle}`}
      >
        {trend.positive === true && (
          <svg className="w-3 h-3 text-green-600 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
        )}
        {trend.positive === false && (
          <svg className="w-3 h-3 text-red-600 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        )}
        <span>{trend.text}</span>
      </div>
      <div className="text-xs text-gray-500 font-medium">in the last {days} days</div>
      <span className="sr-only">{days} Days</span>
    </div>
  );
}

export default function HealthScoreCard({ complianceScore, data, isLoading }: Props) {
  const activeData = complianceScore ?? data ?? DEFAULT_FALLBACK;
  const rawScore = activeData?.overall_score ?? DEFAULT_FALLBACK.overall_score;
  const trend = activeData?.trend ?? DEFAULT_FALLBACK.trend;

  const t90 = formatTrendValue(trend?.last_90_days ?? null);
  const t60 = formatTrendValue(trend?.last_60_days ?? null);
  const t30 = formatTrendValue(trend?.last_30_days ?? null);

  const label = activeData?.score_label ?? (rawScore !== null ? getScoreLabel(rawScore) : "Critical");
  const colorTokens = getScoreColorTokens(rawScore);

  const formattedScore = rawScore !== null
    ? (rawScore > 10 ? (rawScore / 10).toFixed(1) : rawScore.toFixed(1))
    : "—";

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm col-span-1 md:col-span-2 lg:col-span-1 flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-semibold text-gray-900 text-lg">Compliance Health Score</h3>
        <button className="p-1.5 border border-gray-200 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors" aria-label="More options">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Changes Status */}
      <div className="grid grid-cols-3 gap-3 text-center mb-6">
        <TrendPill trend={t90} days={90} />
        <TrendPill trend={t60} days={60} />
        <TrendPill trend={t30} days={30} />
      </div>

      {/* Main Score Box */}
      <div className="flex-1 flex items-center justify-center">
        {isLoading ? (
          <div className="animate-pulse bg-gray-100 rounded-2xl w-full max-w-xs h-44" />
        ) : (
          <div className={`${colorTokens.cardBg} ${colorTokens.cardBorder} rounded-2xl p-6 flex flex-col items-center justify-center w-full max-w-xs shadow-sm border transition-colors`}>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-2 ${colorTokens.badgeBg} ${colorTokens.badgeText} border ${colorTokens.badgeBorder}`}>
              {label}
            </span>
            <span className="text-6xl font-extrabold text-gray-900 tracking-tight my-1">
              {formattedScore}
            </span>
            <span className="text-gray-600 text-sm mb-4">out of 10</span>
            <span className="sr-only">{formattedScore} out of 10</span>
            <a href="#" className="text-xs text-gray-500 hover:text-purple-700 underline decoration-dotted transition-colors text-center">
              How is Compliance Health Score calculated?
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
