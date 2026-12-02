import type { WorkProgressDto, OrganizationFrameworkDto } from "@/types/dashboard-metrics";

interface Props {
  workProgress?: WorkProgressDto | null;
  frameworks?: OrganizationFrameworkDto[];
  isLoading?: boolean;
}

function getFrameworkComplianceScore(f: OrganizationFrameworkDto): number {
  if (f.compliance_breakdown?.compliance_achieved_percentage != null) {
    return f.compliance_breakdown.compliance_achieved_percentage;
  }
  const score = f.compliance_score ?? 0;
  // If score is on a 0-10 scale, normalize to 0-100%
  return score <= 10 ? score * 10 : Math.min(score, 100);
}

export default function ComplianceAchievedCard({ workProgress, frameworks, isLoading }: Props) {
  // Use evidence completion_percentage, or derive normalized average from frameworks
  let rawPct = 0;
  if (workProgress?.evidence?.completion_percentage != null) {
    rawPct = workProgress.evidence.completion_percentage;
  } else if (frameworks && frameworks.length > 0) {
    const totalScore = frameworks.reduce((sum, f) => sum + getFrameworkComplianceScore(f), 0);
    rawPct = totalScore / frameworks.length;
  }

  const pct = Math.max(0, Math.min(100, Math.round(rawPct)));

  const radius = 15.9155;
  const circumference = 2 * Math.PI * radius; // approx 100
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm col-span-1 md:col-span-2 lg:col-span-1 flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-semibold text-gray-900 text-lg">Compliance Achieved</h3>
        <button className="text-gray-500 hover:text-gray-700 p-1.5 rounded-md hover:bg-gray-50" aria-label="More options">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        {isLoading ? (
          <div className="animate-pulse bg-gray-100 rounded-full w-32 h-32 mb-6" />
        ) : (
          <>
            {/* Circle Progress */}
            <div className="relative w-32 h-32 mb-6">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                {/* Background ring */}
                <path
                  className="text-gray-100"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                {/* Progress arc in brand purple */}
                {pct > 0 && (
                  <path
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#7c3aed"
                    className="stroke-purple-600"
                    strokeWidth="3"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">{pct}%</span>
              </div>
            </div>

            {/* Average Completion Summary */}
            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-gray-700">Average Completion</p>
              {workProgress?.evidence ? (
                <p className="text-xs text-gray-500">
                  {workProgress.evidence.completed} / {workProgress.evidence.total} controls completed
                </p>
              ) : frameworks && frameworks.length > 0 ? (
                <p className="text-xs text-gray-500">
                  {frameworks.length} framework{frameworks.length > 1 ? "s" : ""} tracked
                </p>
              ) : (
                <p className="text-xs text-gray-500">
                  Across all active frameworks
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
