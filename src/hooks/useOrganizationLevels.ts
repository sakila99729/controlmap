"use client";

import { useState, useEffect, useCallback } from "react";
import type {
  OrganizationLevel,
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
} from "@/types/organization";
import {
  getOrganizationLevels,
  createOrganizationLevel,
  updateOrganizationLevel,
  deleteOrganizationLevel,
} from "@/lib/api-client";

export interface UseOrganizationLevelsOptions {
  /**
   * If true (default), automatically triggers initial fetch on component mount.
   */
  autoFetch?: boolean;
}

export interface UseOrganizationLevelsReturn {
  levels: OrganizationLevel[];
  isLoading: boolean;
  error: string | null;
  fetchLevels: () => Promise<OrganizationLevel[]>;
  addLevel: (data: CreateOrganizationLevelInput) => Promise<OrganizationLevel>;
  editLevel: (
    id: string | number,
    data: UpdateOrganizationLevelInput
  ) => Promise<OrganizationLevel>;
  removeLevel: (id: string | number) => Promise<void>;
  clearError: () => void;
}

/**
 * Sorts organization levels ascending by rank_order.
 */
function sortLevelsByRank(levels: OrganizationLevel[]): OrganizationLevel[] {
  return [...levels].sort((a, b) => (a.rank_order ?? 0) - (b.rank_order ?? 0));
}

/**
 * Custom React hook for managing Organization Levels state and CRUD operations.
 * Connects exclusively through @/lib/api-client.
 * Automatically refreshes level list after create, update, or delete.
 */
export function useOrganizationLevels(
  options: UseOrganizationLevelsOptions = {}
): UseOrganizationLevelsReturn {
  const { autoFetch = true } = options;

  const [levels, setLevels] = useState<OrganizationLevel[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(autoFetch);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Fetches latest organization levels from API, sorted by rank_order.
   */
  const fetchLevels = useCallback(async (): Promise<OrganizationLevel[]> => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOrganizationLevels();
      const levelList = Array.isArray(data) ? sortLevelsByRank(data) : [];
      setLevels(levelList);
      return levelList;
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to fetch organization levels";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Creates a new organization level and refreshes the level list.
   */
  const addLevel = useCallback(
    async (data: CreateOrganizationLevelInput): Promise<OrganizationLevel> => {
      setIsLoading(true);
      setError(null);
      try {
        const newLevel = await createOrganizationLevel(data);
        const refreshed = await getOrganizationLevels();
        setLevels(Array.isArray(refreshed) ? sortLevelsByRank(refreshed) : []);
        return newLevel;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to create organization level";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Updates an existing organization level and refreshes the level list.
   */
  const editLevel = useCallback(
    async (
      id: string | number,
      data: UpdateOrganizationLevelInput
    ): Promise<OrganizationLevel> => {
      setIsLoading(true);
      setError(null);
      try {
        const updatedLevel = await updateOrganizationLevel(id, data);
        const refreshed = await getOrganizationLevels();
        setLevels(Array.isArray(refreshed) ? sortLevelsByRank(refreshed) : []);
        return updatedLevel;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to update organization level";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Deletes an organization level and refreshes the level list.
   */
  const removeLevel = useCallback(
    async (id: string | number): Promise<void> => {
      setIsLoading(true);
      setError(null);
      try {
        await deleteOrganizationLevel(id);
        const refreshed = await getOrganizationLevels();
        setLevels(Array.isArray(refreshed) ? sortLevelsByRank(refreshed) : []);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to delete organization level";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Initial auto-fetch on mount
  useEffect(() => {
    if (!autoFetch) return;

    let isMounted = true;

    const initialLoad = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getOrganizationLevels();
        if (isMounted) {
          setLevels(Array.isArray(data) ? sortLevelsByRank(data) : []);
        }
      } catch (err: unknown) {
        if (isMounted) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to fetch organization levels";
          setError(message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initialLoad();

    return () => {
      isMounted = false;
    };
  }, [autoFetch]);

  return {
    levels,
    isLoading,
    error,
    fetchLevels,
    addLevel,
    editLevel,
    removeLevel,
    clearError,
  };
}

export default useOrganizationLevels;
