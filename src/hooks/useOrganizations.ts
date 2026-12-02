"use client";

import { useState, useEffect, useCallback } from "react";
import type {
  Organization,
  CreateOrganizationInput,
  UpdateOrganizationInput,
} from "@/types/organization";
import {
  getOrganizations,
  createOrganization,
  updateOrganization,
  deleteOrganization,
} from "@/lib/api-client";

export interface UseOrganizationsOptions {
  /**
   * If true (default), automatically triggers initial fetch on component mount.
   */
  autoFetch?: boolean;
}

export interface UseOrganizationsReturn {
  organizations: Organization[];
  isLoading: boolean;
  error: string | null;
  fetchOrganizations: () => Promise<Organization[]>;
  addOrganization: (data: CreateOrganizationInput) => Promise<Organization>;
  editOrganization: (id: string, data: UpdateOrganizationInput) => Promise<Organization>;
  removeOrganization: (id: string) => Promise<void>;
  clearError: () => void;
}

/**
 * Custom React hook for managing Organization state and CRUD operations.
 * Connects exclusively through @/lib/api-client.
 * Automatically refreshes organization list after create, update, or delete.
 */
export function useOrganizations(
  options: UseOrganizationsOptions = {}
): UseOrganizationsReturn {
  const { autoFetch = true } = options;

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(autoFetch);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Fetches latest organizations from API.
   */
  const fetchOrganizations = useCallback(async (): Promise<Organization[]> => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOrganizations();
      const orgList = Array.isArray(data) ? data : [];
      setOrganizations(orgList);
      return orgList;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to fetch organizations";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Creates a new organization and refreshes the organization list.
   */
  const addOrganization = useCallback(
    async (data: CreateOrganizationInput): Promise<Organization> => {
      setIsLoading(true);
      setError(null);
      try {
        const newOrg = await createOrganization(data);
        const refreshed = await getOrganizations();
        setOrganizations(Array.isArray(refreshed) ? refreshed : []);
        return newOrg;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to create organization";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Updates an existing organization and refreshes the organization list.
   */
  const editOrganization = useCallback(
    async (id: string, data: UpdateOrganizationInput): Promise<Organization> => {
      setIsLoading(true);
      setError(null);
      try {
        const updatedOrg = await updateOrganization(id, data);
        const refreshed = await getOrganizations();
        setOrganizations(Array.isArray(refreshed) ? refreshed : []);
        return updatedOrg;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to update organization";
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Deletes an organization and refreshes the organization list.
   */
  const removeOrganization = useCallback(
    async (id: string): Promise<void> => {
      setIsLoading(true);
      setError(null);
      try {
        await deleteOrganization(id);
        const refreshed = await getOrganizations();
        setOrganizations(Array.isArray(refreshed) ? refreshed : []);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to delete organization";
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
        const data = await getOrganizations();
        if (isMounted) {
          setOrganizations(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (isMounted) {
          const message =
            err instanceof Error ? err.message : "Failed to fetch organizations";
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
    organizations,
    isLoading,
    error,
    fetchOrganizations,
    addOrganization,
    editOrganization,
    removeOrganization,
    clearError,
  };
}

export default useOrganizations;
