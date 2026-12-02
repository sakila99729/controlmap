"use client";

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ComplianceScoreDto, ComplianceScoreHistoryPointDto } from '@/types/dashboard-metrics';

interface Props {
  complianceScore?: ComplianceScoreDto | null;
  history?: ComplianceScoreHistoryPointDto[];
  isLoading?: boolean;
}

/**
 * Format raw date strings into clean, readable labels (e.g. "14 Jun" from "2026-06-14")
 * to prevent truncation and provide clean X-axis readability.
 */
function formatDateLabel(dateStr: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  // Already in "DD Mon" format (e.g. "14 Jun")
  if (/^\d{1,2}\s+[A-Za-z]{3}$/.test(trimmed)) {
    return trimmed;
  }
  // ISO date format YYYY-MM-DD
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    if (monthIndex >= 0 && monthIndex < 12 && !isNaN(day)) {
      return `${day} ${months[monthIndex]}`;
    }
  }
  // General Date parse fallback
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const day = parsed.getUTCDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${day} ${months[parsed.getUTCMonth()]}`;
  }
  return trimmed;
}

/**
 * Generate a smooth cubic bezier SVG path from coordinate points
 */
function createSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 >= points.length ? i + 1 : i + 2];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

const DEFAULT_HISTORY: ComplianceScoreHistoryPointDto[] = [
  { record_date: '2026-06-14', overall_score: 0, score_label: null },
  { record_date: '2026-06-21', overall_score: 0, score_label: null },
  { record_date: '2026-06-28', overall_score: 0, score_label: null },
  { record_date: '2026-07-05', overall_score: 0, score_label: null },
  { record_date: '2026-07-12', overall_score: 0, score_label: null },
];

export default function ProgressHistoryCard({ complianceScore, history, isLoading }: Props) {
  const [metricType, setMetricType] = useState<'assessment' | 'compliance'>('assessment');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Resolve history data
  const rawHistory = history || complianceScore?.history || [];
  const activePoints = rawHistory.length > 0 ? rawHistory.slice(-5) : DEFAULT_HISTORY;

  // Chart coordinate space constants
  const viewBoxWidth = 500;
  const viewBoxHeight = 200;
  const padLeft = 45;
  const padRight = 25;
  const padTop = 20;
  const padBottom = 35;

  const chartWidth = viewBoxWidth - padLeft - padRight; // 430
  const chartHeight = viewBoxHeight - padTop - padBottom; // 145
  const bottomY = padTop + chartHeight; // 165

  // Map data points into exact mathematical SVG coordinates
  const dataPoints = activePoints.map((pt, idx) => {
    const rawScore = Number(pt.overall_score) || 0;
    // Normalize 0-10 or 0-100 scale to percentage (0-100)
    const scorePercent = rawScore <= 10 ? Math.round(rawScore * 10) : Math.min(Math.round(rawScore), 100);
    const clampedScore = Math.max(0, Math.min(100, scorePercent));

    // Distribute X evenly across available chart width with 12px inset
    const x = activePoints.length === 1
      ? padLeft + chartWidth / 2
      : padLeft + 12 + (idx / (activePoints.length - 1)) * (chartWidth - 24);

    // Map Y (100% -> padTop, 0% -> bottomY)
    const y = padTop + chartHeight - (clampedScore / 100) * chartHeight;

    return {
      ...pt,
      rawScore,
      scorePercent,
      formattedDate: formatDateLabel(pt.record_date),
      x,
      y,
    };
  });

  // Generate SVG trendline path and gradient area
  const trendPath = createSmoothPath(dataPoints);
  const areaPath = dataPoints.length > 0
    ? `${trendPath} L ${dataPoints[dataPoints.length - 1].x.toFixed(1)} ${bottomY.toFixed(1)} L ${dataPoints[0].x.toFixed(1)} ${bottomY.toFixed(1)} Z`
    : '';

  // Y-axis grid scale increments
  const yScales = [
    { label: '100%', y: padTop },
    { label: '80%', y: padTop + chartHeight * 0.2 },
    { label: '60%', y: padTop + chartHeight * 0.4 },
    { label: '40%', y: padTop + chartHeight * 0.6 },
    { label: '20%', y: padTop + chartHeight * 0.8 },
    { label: '0%', y: bottomY },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col justify-between h-full">
      {/* Header with Title and Metric Switcher */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Progress History</h3>
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 text-sm text-gray-600 border border-gray-300 rounded-md px-3 py-1.5 bg-white hover:bg-gray-50 transition-colors"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            {metricType === 'assessment' ? 'Assessment' : 'Compliance'}
            <ChevronDown className="w-4 h-4 text-gray-500" />
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 mt-1 w-36 bg-white border border-gray-200 rounded-md shadow-lg z-20 py-1 text-sm">
              <button
                onClick={() => { setMetricType('assessment'); setDropdownOpen(false); }}
                className={`w-full text-left px-3 py-1.5 transition-colors ${
                  metricType === 'assessment'
                    ? 'bg-purple-50 text-purple-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Assessment
              </button>
              <button
                onClick={() => { setMetricType('compliance'); setDropdownOpen(false); }}
                className={`w-full text-left px-3 py-1.5 transition-colors ${
                  metricType === 'compliance'
                    ? 'bg-purple-50 text-purple-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Compliance
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SVG Timeline Chart Area */}
      <div className="w-full h-64 relative flex items-center justify-center">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center animate-pulse bg-gray-50 rounded-lg">
            <span className="text-xs text-gray-400">Loading progress history...</span>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
            className="w-full h-full overflow-visible"
          >
            <defs>
              {/* Subtle Linear Gradient for Trend Area Fill */}
              <linearGradient id="purpleAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines */}
            {yScales.slice(0, -1).map((scale, i) => (
              <line
                key={`grid-${i}`}
                x1={padLeft}
                y1={scale.y}
                x2={viewBoxWidth - padRight}
                y2={scale.y}
                stroke="#f3f4f6"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            ))}

            {/* Bottom 0% Baseline (Solid) */}
            <line
              x1={padLeft}
              y1={bottomY}
              x2={viewBoxWidth - padRight}
              y2={bottomY}
              stroke="#e5e7eb"
              strokeWidth="1.5"
            />

            {/* Left Y-Axis (Solid) */}
            <line
              x1={padLeft}
              y1={padTop}
              x2={padLeft}
              y2={bottomY}
              stroke="#e5e7eb"
              strokeWidth="1.5"
            />

            {/* Y-Axis Percentage Labels */}
            {yScales.map((scale, i) => (
              <text
                key={`y-label-${i}`}
                x={padLeft - 8}
                y={scale.y}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-gray-400 text-[11px] font-medium select-none"
              >
                {scale.label}
              </text>
            ))}

            {/* Area Fill Gradient Under Trendline */}
            {areaPath && (
              <path
                d={areaPath}
                fill="url(#purpleAreaGradient)"
                className="transition-all duration-300"
              />
            )}

            {/* Brand Purple Connecting Polyline / Path */}
            {trendPath && (
              <path
                d={trendPath}
                fill="none"
                stroke="#7c3aed"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-300"
              />
            )}

            {/* Coordinated X-Axis Date Labels */}
            {dataPoints.map((pt, idx) => (
              <text
                key={`x-label-${idx}`}
                x={pt.x}
                y={bottomY + 18}
                textAnchor="middle"
                className="fill-gray-500 text-[11px] font-medium select-none"
              >
                {pt.formattedDate}
              </text>
            ))}

            {/* Interactive SVG Data Dots with Hover States */}
            {dataPoints.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <g
                  key={`dot-${idx}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {/* Invisible hit-area circle for smooth hover detection */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="14"
                    fill="transparent"
                  />
                  {/* Outer halo highlight */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 8 : 0}
                    fill="#ddd6fe"
                    className="transition-all duration-150 pointer-events-none"
                  />
                  {/* Center brand purple dot with white border */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5.5 : 4}
                    fill="#7c3aed"
                    stroke="#ffffff"
                    strokeWidth={isHovered ? 2.5 : 2}
                    className="transition-all duration-150 pointer-events-none"
                  />
                  {/* Accessible SVG Title */}
                  <title>{`${pt.formattedDate}: ${pt.scorePercent}%`}</title>
                </g>
              );
            })}

            {/* Floating Hover Tooltip (Rendered on top to prevent clipping) */}
            {hoveredIdx !== null && dataPoints[hoveredIdx] && (() => {
              const hp = dataPoints[hoveredIdx];
              const isNearTop = hp.y < 42;
              const tooltipY = isNearTop ? hp.y + 12 : hp.y - 28;
              const clampedX = Math.max(padLeft + 30, Math.min(viewBoxWidth - padRight - 30, hp.x));

              return (
                <g
                  transform={`translate(${clampedX}, ${tooltipY})`}
                  className="pointer-events-none transition-all duration-150"
                >
                  <rect
                    x="-26"
                    y="0"
                    width="52"
                    height="20"
                    rx="4"
                    fill="#111827"
                  />
                  <text
                    x="0"
                    y="13"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="600"
                    className="select-none"
                  >
                    {`${hp.scorePercent}%`}
                  </text>
                </g>
              );
            })()}
          </svg>
        )}
      </div>
    </div>
  );
}
