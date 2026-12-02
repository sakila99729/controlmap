"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Building2, ChevronDown, Layers, LogOut, RefreshCw } from "lucide-react";
import useOrganizations from "@/hooks/useOrganizations";
import useOrganizationLevels from "@/hooks/useOrganizationLevels";
import { useAuth } from "@/hooks/useAuth";
import { AuthProvider } from "@/context/AuthContext";
import { getDescendantIds } from "@/components/organizations/utils/tree-builder";

function NavbarInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isOrganizationsPage = pathname?.includes("/organizations");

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
  const logout = authContext?.logout ?? (async () => {});

  const orgId = searchParams?.get?.("orgId") ?? "";
  const levelId = searchParams?.get?.("levelId") ?? "";

  const { organizations } = useOrganizations({ autoFetch: true });
  const { levels } = useOrganizationLevels({ autoFetch: true });

  const userOrgId = user?.organization_id || (user as any)?.organizationId || organization?.id;
  const userRole = String(user?.role || "").toLowerCase();
  const userRoleName = String((user as any)?.role_name || "").toLowerCase();
  const isAdmin =
    (user as any)?.role_id === 1 ||
    userRoleName === "admin" ||
    ["admin", "superadmin", "global_superadmin", "org_admin"].includes(userRole);

  // Subtree calculation: { user.organization_id } ∪ getDescendantIds(user.organization_id)
  // Admins have unrestricted access to the entire organization hierarchy.
  const allowedOrgIds = useMemo(() => {
    if (!user || isAdmin || !userOrgId) {
      return null; // All organizations allowed for admin, superadmin, or unauthenticated
    }

    const targetIdStr = String(userOrgId);
    const ids = new Set<string>([targetIdStr]);

    // Add descendants computed via tree-builder
    const descendants = getDescendantIds(targetIdStr, organizations);
    for (const dId of descendants) {
      ids.add(String(dId));
    }

    // Add accessible ids from lineage payload if available
    const lineageIds = lineage?.accessible_organization_ids || lineage?.accessibleOrganizationIds;
    if (Array.isArray(lineageIds)) {
      for (const lId of lineageIds) {
        ids.add(String(lId));
      }
    }

    return ids;
  }, [user, isAdmin, userOrgId, organizations, lineage]);

  // Filter organizations to ONLY user's hierarchy subtree
  const allowedOrganizations = useMemo(() => {
    if (!allowedOrgIds) {
      return organizations;
    }
    return organizations.filter((org) => allowedOrgIds.has(String(org.id)));
  }, [organizations, allowedOrgIds]);

  // Filter levels to only those present in allowedOrganizations
  const allowedLevels = useMemo(() => {
    if (!allowedOrgIds) {
      return levels;
    }
    const levelIdSet = new Set(allowedOrganizations.map((o) => Number(o.level_id)));
    return levels.filter((lvl) => levelIdSet.has(Number(lvl.id)));
  }, [levels, allowedOrganizations, allowedOrgIds]);

  // Filter organizations by selected levelId if present
  const filteredOrganizations = levelId
    ? allowedOrganizations.filter((org) => String(org.level_id) === String(levelId))
    : allowedOrganizations;

  const searchParamsString =
    typeof searchParams?.toString === "function" ? searchParams.toString() : "";

  function handleOrgChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newOrgId = e.target.value;
    if (newOrgId && allowedOrgIds && !allowedOrgIds.has(String(newOrgId))) {
      // Prevent switching to sibling branches or unrelated parent organizations
      return;
    }
    const params = new URLSearchParams(searchParamsString);
    if (newOrgId) {
      params.set("orgId", newOrgId);
    } else {
      params.delete("orgId");
    }
    if (typeof router?.push === "function") {
      router.push(`/dashboard?${params.toString()}`);
    }
  }

  function handleLevelChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newLevelId = e.target.value;
    const params = new URLSearchParams(searchParamsString);
    if (newLevelId) {
      params.set("levelId", newLevelId);
      // If current selected org does not match new level, select first org in that level
      const validForLevel = allowedOrganizations.some(
        (o) => String(o.id) === orgId && String(o.level_id) === newLevelId
      );
      if (!validForLevel) {
        const firstInLevel = allowedOrganizations.find(
          (o) => String(o.level_id) === newLevelId
        );
        if (firstInLevel) {
          params.set("orgId", String(firstInLevel.id));
        } else {
          params.delete("orgId");
        }
      }
    } else {
      params.delete("levelId");
    }
    if (typeof router?.push === "function") {
      router.push(`/dashboard?${params.toString()}`);
    }
  }

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "success" | "error">("idle");
  const [syncMessage, setSyncMessage] = useState("");

  async function handleManualSync() {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncStatus("idle");
    setSyncMessage("");
    try {
      const endpoint = orgId ? `/api/sync?orgId=${encodeURIComponent(orgId)}` : "/api/sync";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "ScalePad sync failed");
      }
      setSyncStatus("success");
      setSyncMessage(orgId ? "Synced!" : `Synced ${data.syncedCount || 0} org(s)!`);

      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("controlmap:sync-completed", { detail: data }));
      }
      if (typeof router?.refresh === "function") {
        router.refresh();
      }

      setTimeout(() => {
        setSyncStatus("idle");
        setSyncMessage("");
      }, 3500);
    } catch (err: any) {
      setSyncStatus("error");
      setSyncMessage(err?.message || "Sync failed");
      setTimeout(() => {
        setSyncStatus("idle");
        setSyncMessage("");
      }, 4000);
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Graceful error handling
    } finally {
      if (typeof router?.push === "function") {
        router.push("/");
      }
    }
  }

  const selectCls =
    "h-9 pl-8 pr-7 bg-white hover:bg-gray-50/80 text-gray-700 text-xs font-medium border border-gray-200 hover:border-purple-300 rounded-lg appearance-none cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 focus:bg-white shadow-xs";

  // User display metadata
  const displayName =
    user?.fullName ||
    user?.full_name ||
    (user?.email ? user.email.split("@")[0] : "");
  const assignedOrgName =
    organization?.name || (userOrgId ? `Organization #${userOrgId}` : "");
  const roleName = user?.role ? user.role.replace("_", " ") : "";
  const initials = displayName
    ? displayName
        .split(" ")
        .filter(Boolean)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "SA";

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-10 shadow-xs">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-gray-900 tracking-tight">
          {isOrganizationsPage ? "Organizations" : "Dashboard"}
        </h1>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Filters - Hidden on Organizations page */}
        {!isOrganizationsPage && (
          <>
            <div className="hidden md:flex items-center gap-2.5">
              {/* Organization Level filter */}
              <div className="relative flex items-center group">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-purple-600 transition-colors">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <select
                  className={`${selectCls} min-w-[130px]`}
                  value={levelId}
                  onChange={handleLevelChange}
                  aria-label="Filter by organization level"
                >
                  <option value="">All Levels</option>
                  {allowedLevels.map((level) => (
                    <option key={level.id} value={String(level.id)}>
                      {level.level_name}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-purple-600 transition-colors">
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>

              {/* Organization filter (Scoped to subtree) */}
              <div className="relative flex items-center group">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-purple-600 transition-colors">
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <select
                  className={`${selectCls} min-w-[170px] max-w-[220px] truncate`}
                  value={orgId}
                  onChange={handleOrgChange}
                  aria-label="Filter by organization"
                >
                  <option value="">Select Organization</option>
                  {filteredOrganizations.map((org) => (
                    <option key={org.id} value={String(org.id)}>
                      {org.name}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-purple-600 transition-colors">
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>

            {/* Divider */}
            <div className="hidden md:block h-6 w-px bg-gray-200" aria-hidden="true" />
          </>
        )}

        {/* Manual ScalePad Sync Button */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            className={`h-9 px-3 flex items-center gap-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-purple-500/20 ${
              isSyncing
                ? "bg-purple-50 text-purple-700 border-purple-300 cursor-not-allowed"
                : syncStatus === "success"
                ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                : syncStatus === "error"
                ? "bg-rose-50 text-rose-700 border-rose-300"
                : "bg-white hover:bg-gray-50 text-gray-700 hover:text-purple-700 border-gray-200 hover:border-purple-300"
            }`}
            title={orgId ? "Sync selected organization with ScalePad" : "Sync all organizations with ScalePad"}
            aria-label="Synchronize data from ScalePad"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isSyncing
                  ? "animate-spin text-purple-600"
                  : syncStatus === "success"
                  ? "text-emerald-600"
                  : syncStatus === "error"
                  ? "text-rose-600"
                  : "text-gray-500 group-hover:text-purple-600"
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">
              {isSyncing
                ? "Syncing..."
                : syncStatus === "success"
                ? (syncMessage || "Synced!")
                : syncStatus === "error"
                ? (syncMessage || "Sync Failed")
                : "Sync"}
            </span>
          </button>
        </div>

        {/* Authenticated User Profile & Logout */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <div
                className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-600 to-indigo-700 text-white flex items-center justify-center font-bold text-xs shadow-xs ring-2 ring-purple-100 shrink-0 select-none"
                title={displayName ? `${displayName}${roleName ? ` (${roleName})` : ""}` : undefined}
                aria-label={`User avatar for ${displayName}`}
              >
                {initials}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-red-100 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <div
              className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs border border-purple-200"
              aria-label="User avatar"
            >
              {initials}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default function TopNavbar() {
  return (
    <AuthProvider>
      <Suspense
        fallback={
          <header className="h-16 bg-white border-b border-gray-200 flex items-center px-6 sticky top-0 z-10">
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
          </header>
        }
      >
        <NavbarInner />
      </Suspense>
    </AuthProvider>
  );
}
