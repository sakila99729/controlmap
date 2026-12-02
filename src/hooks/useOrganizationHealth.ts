"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import type {
  Organization,
  OrganizationHealthState,
  ScalePadHealthResponse,
} from "../types/organization";
import { getOrganizationScalePadHealth } from "../lib/api-client";

// Module-level in-memory cache to persist health states across component remounts and view switches
const globalHealthCache: Record<
  string,
  { state: OrganizationHealthState; urlConnectionName?: string | null }
> = {};

/**
 * Helper to clear the module-level health cache (primarily for tests and resets).
 */
export function clearHealthCache(): void {
  for (const key of Object.keys(globalHealthCache)) {
    delete globalHealthCache[key];
  }
}

/**
 * Helper to inspect cache directly (useful in unit tests).
 */
export function getCachedHealth(orgId: string): OrganizationHealthState | undefined {
  return globalHealthCache[orgId]?.state;
}

export interface UseOrganizationHealthReturn {
  healthMap: Record<string, OrganizationHealthState>;
  getHealth: (orgId: string) => OrganizationHealthState;
  refreshHealth: (orgId?: string) => Promise<void>;
  isLoading: boolean;
}

interface NormalizedOrg {
  id: string;
  url_connection_name?: string | null;
  isSingleId?: boolean;
}

/**
 * Determines whether an organization lacks a configured URL connection name.
 * For explicit single ID lookups without an Organization object, returns false
 * so the backend route can be queried for that ID.
 */
function isMissingConnectionName(org: NormalizedOrg): boolean {
  if (org.isSingleId) {
    return false;
  }
  return !org.url_connection_name || org.url_connection_name.trim() === "";
}

/**
 * Custom hook to manage and cache ScalePad health status for organizations.
 *
 * Optimizations:
 * 1. Missing or empty `url_connection_name` immediately resolves locally to
 *    `{ status: 'Not Connected', connected: false, loading: false }` without dispatching HTTP requests.
 * 2. In-memory caching preserves fetched status across view mode switches (Tree vs. Table)
 *    and component remounts without refetching or flickering.
 * 3. Handles all network errors gracefully, defaulting to 'Not Connected' with an error message.
 */
export function useOrganizationHealth(
  organizationsInput?: Organization[] | Organization | string | null
): UseOrganizationHealthReturn {
  // Normalize input into an array of { id, url_connection_name, isSingleId }
  const normalizedOrgs = useMemo<NormalizedOrg[]>(() => {
    if (!organizationsInput) {
      return [];
    }
    if (typeof organizationsInput === "string") {
      return [{ id: organizationsInput, url_connection_name: undefined, isSingleId: true }];
    }
    if (Array.isArray(organizationsInput)) {
      return organizationsInput.map((org) => ({
        id: String(org.id),
        url_connection_name: org.url_connection_name,
        isSingleId: false,
      }));
    }
    return [
      {
        id: String(organizationsInput.id),
        url_connection_name: organizationsInput.url_connection_name,
        isSingleId: false,
      },
    ];
  }, [organizationsInput]);

  // Compute initial state from global cache or instant resolution
  const [healthMap, setHealthMap] = useState<Record<string, OrganizationHealthState>>(() => {
    const initial: Record<string, OrganizationHealthState> = {};
    for (const org of normalizedOrgs) {
      if (isMissingConnectionName(org)) {
        initial[org.id] = {
          status: "Not Connected",
          connected: false,
          loading: false,
        };
      } else if (globalHealthCache[org.id]) {
        initial[org.id] = globalHealthCache[org.id].state;
      }
    }
    return initial;
  });

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Fetch or resolve health for a single organization
  const fetchSingleOrgHealth = useCallback(
    async (
      org: NormalizedOrg,
      forceRefresh = false
    ): Promise<OrganizationHealthState> => {
      // Crucial Optimization: Instant local resolution with 0 network calls for missing url_connection_name
      if (isMissingConnectionName(org)) {
        const notConnectedState: OrganizationHealthState = {
          status: "Not Connected",
          connected: false,
          loading: false,
        };
        globalHealthCache[org.id] = {
          state: notConnectedState,
          urlConnectionName: org.url_connection_name,
        };
        return notConnectedState;
      }

      // Check cache if not force refreshing
      if (
        !forceRefresh &&
        globalHealthCache[org.id] &&
        globalHealthCache[org.id].urlConnectionName === org.url_connection_name &&
        !globalHealthCache[org.id].state.loading
      ) {
        return globalHealthCache[org.id].state;
      }

      // Dispatch ScalePad health check API call
      try {
        const res: ScalePadHealthResponse = await getOrganizationScalePadHealth(org.id);
        const resolvedState: OrganizationHealthState = {
          status: res.status || (res.connected ? "Connected" : "Not Connected"),
          connected: Boolean(res.connected),
          loading: false,
          client_name: res.client_name ?? null,
          reason: res.reason,
        };
        globalHealthCache[org.id] = {
          state: resolvedState,
          urlConnectionName: org.url_connection_name,
        };
        return resolvedState;
      } catch (err: unknown) {
        const errorState: OrganizationHealthState = {
          status: "Not Connected",
          connected: false,
          loading: false,
          error: err instanceof Error ? err.message : "Failed to fetch ScalePad health",
        };
        globalHealthCache[org.id] = {
          state: errorState,
          urlConnectionName: org.url_connection_name,
        };
        return errorState;
      }
    },
    []
  );

  // Synchronize and fetch health whenever normalizedOrgs change
  useEffect(() => {
    let cancelled = false;

    const runSync = async () => {
      const updates: Record<string, OrganizationHealthState> = {};
      const toFetch: NormalizedOrg[] = [];

      for (const org of normalizedOrgs) {
        if (isMissingConnectionName(org)) {
          const instantState: OrganizationHealthState = {
            status: "Not Connected",
            connected: false,
            loading: false,
          };
          updates[org.id] = instantState;
          globalHealthCache[org.id] = {
            state: instantState,
            urlConnectionName: org.url_connection_name,
          };
        } else if (
          globalHealthCache[org.id] &&
          globalHealthCache[org.id].urlConnectionName === org.url_connection_name &&
          !globalHealthCache[org.id].state.loading
        ) {
          updates[org.id] = globalHealthCache[org.id].state;
        } else {
          // Mark as loading
          const loadingState: OrganizationHealthState = {
            status: "Not Connected",
            connected: false,
            loading: true,
          };
          updates[org.id] = loadingState;
          globalHealthCache[org.id] = {
            state: loadingState,
            urlConnectionName: org.url_connection_name,
          };
          toFetch.push(org);
        }
      }

      if (isMountedRef.current && !cancelled) {
        setHealthMap((prev) => ({ ...prev, ...updates }));
      }

      if (toFetch.length === 0) return;

      // Execute fetches in parallel
      await Promise.all(
        toFetch.map(async (org) => {
          const result = await fetchSingleOrgHealth(org, false);
          if (isMountedRef.current && !cancelled) {
            setHealthMap((prev) => ({
              ...prev,
              [org.id]: result,
            }));
          }
        })
      );
    };

    runSync();

    return () => {
      cancelled = true;
    };
  }, [normalizedOrgs, fetchSingleOrgHealth]);

  // Refresh health method
  const refreshHealth = useCallback(
    async (orgId?: string): Promise<void> => {
      if (orgId) {
        const targetOrg = normalizedOrgs.find((o) => o.id === orgId) || {
          id: orgId,
          url_connection_name: undefined,
          isSingleId: true,
        };

        if (isMissingConnectionName(targetOrg)) {
          const instantState: OrganizationHealthState = {
            status: "Not Connected",
            connected: false,
            loading: false,
          };
          if (isMountedRef.current) {
            setHealthMap((prev) => ({ ...prev, [orgId]: instantState }));
          }
          globalHealthCache[orgId] = {
            state: instantState,
            urlConnectionName: targetOrg.url_connection_name,
          };
          return;
        }

        // Mark single org as loading
        if (isMountedRef.current) {
          setHealthMap((prev) => ({
            ...prev,
            [orgId]: {
              ...(prev[orgId] || { status: "Not Connected", connected: false }),
              loading: true,
            },
          }));
        }

        const result = await fetchSingleOrgHealth(targetOrg, true);
        if (isMountedRef.current) {
          setHealthMap((prev) => ({
            ...prev,
            [orgId]: result,
          }));
        }
      } else {
        // Refresh all organizations in the list
        if (isMountedRef.current) {
          setHealthMap((prev) => {
            const next = { ...prev };
            for (const org of normalizedOrgs) {
              if (!isMissingConnectionName(org)) {
                next[org.id] = {
                  ...(next[org.id] || { status: "Not Connected", connected: false }),
                  loading: true,
                };
              }
            }
            return next;
          });
        }

        await Promise.all(
          normalizedOrgs.map(async (org) => {
            const result = await fetchSingleOrgHealth(org, true);
            if (isMountedRef.current) {
              setHealthMap((prev) => ({
                ...prev,
                [org.id]: result,
              }));
            }
          })
        );
      }
    },
    [normalizedOrgs, fetchSingleOrgHealth]
  );

  // Getter for an organization's health state
  const getHealth = useCallback(
    (orgId: string): OrganizationHealthState => {
      if (healthMap[orgId]) {
        return healthMap[orgId];
      }
      if (globalHealthCache[orgId]) {
        return globalHealthCache[orgId].state;
      }
      return {
        status: "Not Connected",
        connected: false,
        loading: false,
      };
    },
    [healthMap]
  );

  const isLoading = useMemo(() => {
    return Object.values(healthMap).some((h) => h.loading);
  }, [healthMap]);

  return {
    healthMap,
    getHealth,
    refreshHealth,
    isLoading,
  };
}

export default useOrganizationHealth;
