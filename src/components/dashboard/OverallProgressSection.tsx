"use client";

import React, { useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import type { OrganizationFrameworkDto, WorkProgressDto } from '@/types/dashboard-metrics';

interface Props {
  frameworks?: OrganizationFrameworkDto[];
  workProgress?: WorkProgressDto | null;
  isLoading?: boolean;
}

export default function OverallProgressSection({ frameworks = [], workProgress, isLoading }: Props) {
  const [activeTab, setActiveTab] = useState<'overall' | string>('overall');

  // Only use real frameworks passed from the database/API (no hardcoded fake frameworks)
  const displayFrameworks = frameworks;

  // Find currently active framework if a specific framework tab is chosen
  const currentFramework = displayFrameworks.find(f => f.api_framework_id === activeTab);

  // Assessment answered stats (from framework breakdown or workProgress assessments)
  // If data exists, show that value. If no data exists, cleanly default to 0.
  const assessYes = activeTab === 'overall'
    ? (workProgress?.assessments?.yes ?? (currentFramework?.assessment_breakdown?.yes ?? 0))
    : (currentFramework?.assessment_breakdown?.yes ?? 0);

  const assessPartially = activeTab === 'overall'
    ? (workProgress?.assessments?.partially ?? (currentFramework?.assessment_breakdown?.partially ?? 0))
    : (currentFramework?.assessment_breakdown?.partially ?? 0);

  const assessNo = activeTab === 'overall'
    ? (workProgress?.assessments?.no ?? (currentFramework?.assessment_breakdown?.no ?? 0))
    : (currentFramework?.assessment_breakdown?.no ?? 0);

  const assessNotAnswered = activeTab === 'overall'
    ? (workProgress?.assessments?.not_answered ?? (currentFramework?.assessment_breakdown?.not_answered ?? 0))
    : (currentFramework?.assessment_breakdown?.not_answered ?? 0);

  const assessTotal = assessYes + assessPartially + assessNo + assessNotAnswered;
  
  const answeredCount = assessYes + assessPartially + assessNo;
  const answeredPercentage = assessTotal > 0 ? Math.round((answeredCount / assessTotal) * 100) : 0;

  // Horizontal bar percentages
  const yesPct = assessTotal > 0 ? (assessYes / assessTotal) * 100 : 0;
  const partPct = assessTotal > 0 ? (assessPartially / assessTotal) * 100 : 0;
  const noPct = assessTotal > 0 ? (assessNo / assessTotal) * 100 : 0;
  const notAnsPct = assessTotal > 0 ? (assessNotAnswered / assessTotal) * 100 : 0;

  // Action Items stats
  const actionCompleted = workProgress?.action_items?.completed ?? 0;
  const actionInProgress = workProgress?.action_items?.in_progress ?? 0;
  const actionAssigned = workProgress?.action_items?.review ?? 0;
  const actionTotal = workProgress?.action_items?.total ?? (actionCompleted + actionInProgress + actionAssigned);
  const actionPct = workProgress?.action_items?.completion_percentage ?? (actionTotal > 0 ? Math.round((actionCompleted / actionTotal) * 100) : 0);

  // Evidence stats
  const evApproved = workProgress?.evidence?.completed ?? 0;
  const evPending = workProgress?.evidence?.review ?? 0;
  const evMissing = workProgress?.evidence?.not_started ?? 0;
  const evTotal = workProgress?.evidence?.total ?? (evApproved + evPending + evMissing);
  const evPct = workProgress?.evidence?.completion_percentage ?? (evTotal > 0 ? Math.round((evApproved / evTotal) * 100) : 0);

  // Documents stats
  const docApproved = workProgress?.documents?.approved ?? 0;
  const docPending = workProgress?.documents?.in_review ?? 0;
  const docMissing = workProgress?.documents?.draft ?? 0;
  const docTotal = workProgress?.documents?.total ?? (docApproved + docPending + docMissing);
  const docPct = workProgress?.documents?.approved_percentage ?? (docTotal > 0 ? Math.round((docApproved / docTotal) * 100) : 0);

  // Controls stats
  const ctrlImpl = workProgress?.controls?.implemented ?? 0;
  const ctrlInProg = workProgress?.controls?.in_progress ?? 0;
  const ctrlUnimpl = workProgress?.controls?.not_implemented ?? 0;
  const ctrlTotal = workProgress?.controls?.total ?? (ctrlImpl + ctrlInProg + ctrlUnimpl);
  const ctrlPct = workProgress?.controls?.implementation_percentage ?? (ctrlTotal > 0 ? Math.round((ctrlImpl / ctrlTotal) * 100) : 0);

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overall')}
          className={`px-4 py-2 font-medium text-sm border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'overall'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Overall Progress
        </button>
        {displayFrameworks.map((fw) => (
          <button
            key={fw.id}
            onClick={() => setActiveTab(fw.api_framework_id)}
            className={`px-4 py-2 font-medium text-sm border-b-2 whitespace-nowrap transition-colors ${
              activeTab === fw.api_framework_id
                ? 'border-purple-600 text-purple-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {fw.framework_name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Assessment Answered Wide Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 md:col-span-2 lg:col-span-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Assessment Answered</h3>
            <button className="text-gray-400 hover:text-gray-600" aria-label="More options">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>

          {isLoading ? (
            <div className="h-28 flex items-center justify-center animate-pulse bg-gray-50 rounded" />
          ) : (
            <div className="flex flex-col md:flex-row items-center gap-8">
              {/* Donut chart */}
              <div className="relative w-28 h-28 flex-shrink-0">
                <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                  <path
                    className="stroke-gray-100"
                    fill="none"
                    strokeWidth="3.5"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  {answeredPercentage > 0 && (
                    <path
                      className="stroke-purple-600 transition-all duration-500"
                      fill="none"
                      strokeWidth="3.5"
                      strokeDasharray={`${answeredPercentage} 100`}
                      strokeLinecap="round"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-gray-900">{answeredPercentage}%</span>
                  <span className="text-xs text-gray-500 text-center leading-tight">Answered</span>
                </div>
              </div>

              {/* Stacked bar & breakdown */}
              <div className="flex-1 w-full">
                <div className="h-4 w-full bg-gray-100 rounded-full overflow-hidden flex mb-4 border border-gray-200">
                  {yesPct > 0 && (
                    <div
                      className="h-full bg-green-500 transition-all duration-300 hover:opacity-90"
                      style={{ width: `${yesPct}%` }}
                      title={`Yes: ${assessYes} (${Math.round(yesPct)}%)`}
                    />
                  )}
                  {partPct > 0 && (
                    <div
                      className="h-full bg-yellow-500 transition-all duration-300 hover:opacity-90"
                      style={{ width: `${partPct}%` }}
                      title={`Partially: ${assessPartially} (${Math.round(partPct)}%)`}
                    />
                  )}
                  {noPct > 0 && (
                    <div
                      className="h-full bg-red-500 transition-all duration-300 hover:opacity-90"
                      style={{ width: `${noPct}%` }}
                      title={`No: ${assessNo} (${Math.round(noPct)}%)`}
                    />
                  )}
                  {notAnsPct > 0 && (
                    <div
                      className="h-full bg-gray-300 transition-all duration-300 hover:opacity-90"
                      style={{ width: `${notAnsPct}%` }}
                      title={`Not Answered: ${assessNotAnswered} (${Math.round(notAnsPct)}%)`}
                    />
                  )}
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
                    <span className="text-gray-600"><span className="font-semibold text-gray-900">{assessYes}</span> Yes</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                    <span className="text-gray-600"><span className="font-semibold text-gray-900">{assessPartially}</span> Partially</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    <span className="text-gray-600"><span className="font-semibold text-gray-900">{assessNo}</span> No</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                    <span className="text-gray-600"><span className="font-semibold text-gray-900">{assessNotAnswered}</span> Not Answered</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4 Small Cards */}
        {/* Card 1: Action Items */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 col-span-1">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Action Items</h3>
            <button className="text-gray-400 hover:text-gray-600" aria-label="Action items menu">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <path
                  className="stroke-gray-100"
                  fill="none"
                  strokeWidth="4"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {actionPct > 0 && (
                  <path
                    className="stroke-green-500 transition-all duration-500"
                    fill="none"
                    strokeWidth="4"
                    strokeDasharray={`${actionPct} 100`}
                    strokeLinecap="round"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs font-bold text-gray-900">{Math.round(actionPct)}%</span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 text-xs flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-gray-600">Completed</span>
                </div>
                <span className="font-semibold text-gray-900">{actionCompleted}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="text-gray-600">In Progress</span>
                </div>
                <span className="font-semibold text-gray-900">{actionInProgress}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-yellow-500" />
                  <span className="text-gray-600">Assigned</span>
                </div>
                <span className="font-semibold text-gray-900">{actionAssigned}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Evidence */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 col-span-1">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Evidence</h3>
            <button className="text-gray-400 hover:text-gray-600" aria-label="Evidence menu">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <path
                  className="stroke-gray-100"
                  fill="none"
                  strokeWidth="4"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {evPct > 0 && (
                  <path
                    className="stroke-green-500 transition-all duration-500"
                    fill="none"
                    strokeWidth="4"
                    strokeDasharray={`${evPct} 100`}
                    strokeLinecap="round"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs font-bold text-gray-900">{Math.round(evPct)}%</span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 text-xs flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-gray-600">Approved</span>
                </div>
                <span className="font-semibold text-gray-900">{evApproved}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-yellow-500" />
                  <span className="text-gray-600">Pending</span>
                </div>
                <span className="font-semibold text-gray-900">{evPending}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-gray-300" />
                  <span className="text-gray-600">Missing</span>
                </div>
                <span className="font-semibold text-gray-900">{evMissing}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Documents */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 col-span-1">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Documents</h3>
            <button className="text-gray-400 hover:text-gray-600" aria-label="Documents menu">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <path
                  className="stroke-gray-100"
                  fill="none"
                  strokeWidth="4"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {docPct > 0 && (
                  <path
                    className="stroke-green-500 transition-all duration-500"
                    fill="none"
                    strokeWidth="4"
                    strokeDasharray={`${docPct} 100`}
                    strokeLinecap="round"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs font-bold text-gray-900">{Math.round(docPct)}%</span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 text-xs flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-gray-600">Approved</span>
                </div>
                <span className="font-semibold text-gray-900">{docApproved}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-yellow-500" />
                  <span className="text-gray-600">Pending</span>
                </div>
                <span className="font-semibold text-gray-900">{docPending}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-gray-300" />
                  <span className="text-gray-600">Missing</span>
                </div>
                <span className="font-semibold text-gray-900">{docMissing}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Controls */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 col-span-1">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Controls</h3>
            <button className="text-gray-400 hover:text-gray-600" aria-label="Controls menu">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <path
                  className="stroke-gray-100"
                  fill="none"
                  strokeWidth="4"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {ctrlPct > 0 && (
                  <path
                    className="stroke-green-500 transition-all duration-500"
                    fill="none"
                    strokeWidth="4"
                    strokeDasharray={`${ctrlPct} 100`}
                    strokeLinecap="round"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs font-bold text-gray-900">{Math.round(ctrlPct)}%</span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 text-xs flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-gray-600">Implemented</span>
                </div>
                <span className="font-semibold text-gray-900">{ctrlImpl}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="text-gray-600">In Progress</span>
                </div>
                <span className="font-semibold text-gray-900">{ctrlInProg}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-gray-300" />
                  <span className="text-gray-600">Unimplemented</span>
                </div>
                <span className="font-semibold text-gray-900">{ctrlUnimpl}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
