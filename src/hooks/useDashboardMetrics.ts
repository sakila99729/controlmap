"use client";

import { useState, useEffect, useCallback } from "react";
import { getDashboardMetrics } from "@/lib/api-client";
import type { DashboardMetricsDto } from "@/types/dashboard-metrics";

export interface UseDashboardMetricsReturn {
  metrics: DashboardMetricsDto | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useDashboardMetrics(
  organizationId?: string | number | null,
  levelId?: string | number | null
): UseDashboardMetricsReturn {
  const [metrics, setMetrics] = useState<DashboardMetricsDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!organizationId) {
      setMetrics(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDashboardMetrics(organizationId);
      setMetrics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard metrics");
    } finally {
      setIsLoading(false);
    }
  }, [organizationId, levelId]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const handleSync = () => {
      fetchData();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("controlmap:sync-completed", handleSync);
      return () => {
        window.removeEventListener("controlmap:sync-completed", handleSync);
      };
    }
  }, [fetchData]);

  return { metrics, isLoading, error, refresh: fetchData };
}

export default useDashboardMetrics;
