"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HealthScoreCard from "@/components/dashboard/HealthScoreCard";
import RiskOverviewCard from "@/components/dashboard/RiskOverviewCard";
import ComplianceAchievedCard from "@/components/dashboard/ComplianceAchievedCard";
import AutomatedScanCard from "@/components/dashboard/AutomatedScanCard";
import ProgressHistoryCard from "@/components/dashboard/ProgressHistoryCard";
import OverallProgressSection from "@/components/dashboard/OverallProgressSection";
import { useDashboardMetrics } from "@/hooks/useDashboardMetrics";
import { useAuth } from "@/hooks/useAuth";
import { AuthProvider } from "@/context/AuthContext";

function DashboardContentInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Consume useAuth() hook safely
  let authContext: ReturnType<typeof useAuth> | null = null;
  try {
    authContext = useAuth();
  } catch {
    authContext = null;
  }

  const user = authContext?.user ?? null;
  const organization = authContext?.organization ?? null;
  const lineage = authContext?.lineage ?? null;
  const authLoading = authContext?.isLoading ?? false;

  const queryOrgId = searchParams?.get?.("orgId");
  const levelId = searchParams?.get?.("levelId");

  const userOrgId = user?.organization_id || (user as any)?.organizationId || organization?.id;
  const userRole = String(user?.role || "").toLowerCase();
  const userRoleName = String((user as any)?.role_name || "").toLowerCase();
  const isAdmin =
    (user as any)?.role_id === 1 ||
    userRoleName === "admin" ||
    ["admin", "superadmin", "global_superadmin", "org_admin"].includes(userRole);

  const accessibleIds: string[] =
    lineage?.accessible_organization_ids ||
    lineage?.accessibleOrganizationIds ||
    (userOrgId ? [String(userOrgId)] : []);

  // Branch scoping guard:
  // If orgId search param specifies an organization that is NOT in lineage.accessible_organization_ids
  // (and user is not an Admin or global superadmin), restrict view and show an unauthorized branch message.
  const isUnauthorizedBranch = Boolean(
    !authLoading &&
    user &&
    !isAdmin &&
    queryOrgId &&
    accessibleIds.length > 0 &&
    !accessibleIds.includes(String(queryOrgId))
  );

  // Default orgId resolution:
  // When no orgId search param is provided in the URL, automatically default the active organization
  // to user.organization_id (or user's organization).
  const effectiveOrgId = isUnauthorizedBranch
    ? null
    : (queryOrgId || (userOrgId ? String(userOrgId) : null));

  const searchParamsString =
    typeof searchParams?.toString === "function" ? searchParams.toString() : "";

  // Automatically default the active organization in the URL when missing
  useEffect(() => {
    if (!queryOrgId && userOrgId && !authLoading) {
      const params = new URLSearchParams(searchParamsString);
      params.set("orgId", String(userOrgId));
      if (typeof router?.replace === "function") {
        router.replace(`/dashboard?${params.toString()}`);
      } else if (typeof router?.push === "function") {
        router.push(`/dashboard?${params.toString()}`);
      }
    }
  }, [queryOrgId, userOrgId, authLoading, router, searchParamsString]);

  const { metrics, isLoading, error } = useDashboardMetrics(effectiveOrgId, levelId);

  const displayName =
    user?.fullName ||
    user?.full_name ||
    (user?.email ? user.email.split("@")[0] : "Sakila");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {metrics?.organization_name ?? (effectiveOrgId ? "Loading..." : "Dashboard")}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back, {displayName}! Here is what&apos;s happening with your compliance posture today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white text-sm font-medium rounded-lg shadow-sm transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            Generate Report
          </button>
        </div>
      </div>

      {/* Branch Scoping Guard Alert */}
      {isUnauthorizedBranch && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-800 space-y-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 shrink-0 mt-0.5">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-red-900">
                Unauthorized Organization Branch
              </h3>
              <p className="text-sm text-red-700 mt-1">
                You do not have permission to view organization ID &ldquo;{queryOrgId}&rdquo;. Your account access is restricted to your assigned organization hierarchy branch and its descendants.
              </p>
            </div>
          </div>
          {userOrgId && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  const params = new URLSearchParams(searchParamsString);
                  params.set("orgId", String(userOrgId));
                  if (typeof router?.push === "function") {
                    router.push(`/dashboard?${params.toString()}`);
                  }
                }}
                className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                Return to My Organization ({organization?.name || `ID: ${userOrgId}`})
              </button>
            </div>
          )}
        </div>
      )}

      {/* No Organization Selected Alert (Only when not unauthorized and no effective org) */}
      {!effectiveOrgId && !isUnauthorizedBranch && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
          No organization selected. Use the <strong>Organization</strong> dropdown above to choose an organization.
        </div>
      )}

      {error && !isUnauthorizedBranch && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          Failed to load metrics: {error}
        </div>
      )}

      {/* When unauthorized, metrics and scores are restricted */}
      {!isUnauthorizedBranch && (
        <>
          {/* Top 3 Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <HealthScoreCard complianceScore={metrics?.compliance_score} isLoading={isLoading} />
            <RiskOverviewCard riskScore={metrics?.risk_score} isLoading={isLoading} />
            <ComplianceAchievedCard
              workProgress={metrics?.work_progress}
              frameworks={metrics?.frameworks}
              isLoading={isLoading}
            />
          </div>

          {/* Progress History & Automated Scan */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <ProgressHistoryCard complianceScore={metrics?.compliance_score} isLoading={isLoading} />
            </div>
            <div className="lg:col-span-1">
              <AutomatedScanCard />
            </div>
          </div>

          {/* Overall Progress Section (Frameworks & Work Progress) */}
          <OverallProgressSection
            frameworks={metrics?.frameworks}
            workProgress={metrics?.work_progress}
            isLoading={isLoading}
          />
        </>
      )}
    </div>
  );
}

export default function DashboardContent() {
  return (
    <AuthProvider>
      <DashboardContentInner />
    </AuthProvider>
  );
}
