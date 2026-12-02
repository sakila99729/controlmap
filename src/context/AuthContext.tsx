"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import {
  apiClient,
  RegisterRequestData,
  LoginRequestData,
  AuthResponseData,
  UserMeData,
} from "@/lib/api-client";

export interface AuthUser {
  id: string;
  email: string;
  fullName?: string;
  full_name?: string;
  organizationId?: string;
  organization_id?: string;
  role_id?: number;
  roleId?: number;
  role_name?: string;
  roleName?: string;
  role?: string;
  status?: string;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export interface AuthOrganization {
  id: string;
  name: string;
  code: string;
  level_id: number;
  parent_id?: string | null;
  lineage_path?: string | null;
  status?: string;
  url_connection_name?: string | null;
}

export interface AuthLineage {
  current?: AuthOrganization;
  ancestors: AuthOrganization[];
  descendants: AuthOrganization[];
  accessibleOrganizationIds: string[];
  accessible_organization_ids?: string[];
}

export interface AuthContextType {
  user: AuthUser | null;
  organization: AuthOrganization | null;
  lineage: AuthLineage | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (
    dataOrEmail: LoginRequestData | string,
    maybePassword?: string
  ) => Promise<AuthResponseData>;
  register: (data: RegisterRequestData) => Promise<AuthResponseData>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserMeData | null>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeUser(rawUser: any): AuthUser | null {
  if (!rawUser) return null;
  const fullName = rawUser.fullName || rawUser.full_name || "";
  const orgId = String(
    rawUser.organizationId !== undefined
      ? rawUser.organizationId
      : rawUser.organization_id !== undefined
      ? rawUser.organization_id
      : ""
  );

  const roleId =
    rawUser.role_id !== undefined && rawUser.role_id !== null
      ? Number(rawUser.role_id)
      : rawUser.roleId !== undefined && rawUser.roleId !== null
      ? Number(rawUser.roleId)
      : undefined;

  const roleName =
    rawUser.role_name ||
    rawUser.roleName ||
    (roleId === 1 ? "Admin" : roleId === 2 ? "User" : rawUser.role);

  return {
    ...rawUser,
    id: String(rawUser.id),
    email: String(rawUser.email || ""),
    fullName,
    full_name: fullName,
    organizationId: orgId,
    organization_id: orgId,
    role_id: roleId,
    roleId,
    role_name: roleName,
    roleName,
    role: rawUser.role || roleName || (roleId === 1 ? "Admin" : "User"),
    status: rawUser.status || "active",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Check if an ancestor provider is already active to prevent duplicate wrappers
  const existingContext = useContext(AuthContext);
  if (existingContext) {
    return <>{children}</>;
  }

  return <AuthProviderInner>{children}</AuthProviderInner>;
}

function AuthProviderInner({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [organization, setOrganization] = useState<AuthOrganization | null>(null);
  const [lineage, setLineage] = useState<AuthLineage | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUser = useCallback(async (): Promise<UserMeData | null> => {
    try {
      const res = await apiClient.getMe();
      if (res && res.success && res.data) {
        const normalized = normalizeUser(res.data.user);
        setUser(normalized);
        const orgData = (res.data.organization as AuthOrganization) || null;
        setOrganization(orgData);

        const currentLineage: AuthLineage = {
          current: orgData || undefined,
          ancestors: (res.data.ancestors as AuthOrganization[]) || [],
          descendants: (res.data.descendants as AuthOrganization[]) || [],
          accessibleOrganizationIds:
            res.data.accessibleOrganizationIds ||
            (orgData ? [orgData.id] : []),
          accessible_organization_ids:
            res.data.accessibleOrganizationIds ||
            (orgData ? [orgData.id] : []),
        };
        setLineage(currentLineage);
        setIsAuthenticated(true);
        setError(null);
        return res.data;
      } else {
        setUser(null);
        setOrganization(null);
        setLineage(null);
        setIsAuthenticated(false);
        return null;
      }
    } catch (err: any) {
      setUser(null);
      setOrganization(null);
      setLineage(null);
      setIsAuthenticated(false);
      return null;
    }
  }, []);

  // Initial session resume on mount
  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      try {
        const res = await apiClient.getMe();
        if (isMounted) {
          if (res && res.success && res.data) {
            const normalized = normalizeUser(res.data.user);
            setUser(normalized);
            const orgData = (res.data.organization as AuthOrganization) || null;
            setOrganization(orgData);

            const currentLineage: AuthLineage = {
              current: orgData || undefined,
              ancestors: (res.data.ancestors as AuthOrganization[]) || [],
              descendants: (res.data.descendants as AuthOrganization[]) || [],
              accessibleOrganizationIds:
                res.data.accessibleOrganizationIds ||
                (orgData ? [orgData.id] : []),
              accessible_organization_ids:
                res.data.accessibleOrganizationIds ||
                (orgData ? [orgData.id] : []),
            };
            setLineage(currentLineage);
            setIsAuthenticated(true);
            setError(null);
          } else {
            setUser(null);
            setOrganization(null);
            setLineage(null);
            setIsAuthenticated(false);
          }
        }
      } catch (err) {
        if (isMounted) {
          setUser(null);
          setOrganization(null);
          setLineage(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(
    async (
      dataOrEmail: LoginRequestData | string,
      maybePassword?: string
    ): Promise<AuthResponseData> => {
      setIsLoading(true);
      setError(null);

      const payload: LoginRequestData =
        typeof dataOrEmail === "string"
          ? { email: dataOrEmail, password: maybePassword || "" }
          : dataOrEmail;

      try {
        const res = await apiClient.login(payload);
        if (!res || !res.success || !res.data) {
          const msg = res?.error || res?.message || "Invalid email or password";
          setError(msg);
          throw new Error(msg);
        }

        const authData = res.data;
        const normalized = normalizeUser(authData.user);
        setUser(normalized);

        if (authData.organization) {
          setOrganization(authData.organization as AuthOrganization);
        }

        setIsAuthenticated(true);
        setError(null);

        // Fetch detailed lineage in background
        try {
          const meRes = await apiClient.getMe();
          if (meRes?.success && meRes?.data) {
            if (meRes.data.organization) {
              setOrganization(meRes.data.organization as AuthOrganization);
            }
            setLineage({
              current: (meRes.data.organization as AuthOrganization) || undefined,
              ancestors: (meRes.data.ancestors as AuthOrganization[]) || [],
              descendants: (meRes.data.descendants as AuthOrganization[]) || [],
              accessibleOrganizationIds:
                meRes.data.accessibleOrganizationIds ||
                (authData.organization ? [String(authData.organization.id)] : []),
              accessible_organization_ids:
                meRes.data.accessibleOrganizationIds ||
                (authData.organization ? [String(authData.organization.id)] : []),
            });
          }
        } catch {
          // Non-fatal if detailed lineage query fails immediately after login
        }

        return authData;
      } catch (err: any) {
        const msg = err.message || "Invalid email or password";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const register = useCallback(
    async (data: RegisterRequestData): Promise<AuthResponseData> => {
      setIsLoading(true);
      setError(null);

      try {
        const res = await apiClient.register(data);
        if (!res || !res.success || !res.data) {
          const msg = res?.error || res?.message || "Registration failed";
          setError(msg);
          throw new Error(msg);
        }

        const authData = res.data;
        const normalized = normalizeUser(authData.user);
        setUser(normalized);

        if (authData.organization) {
          setOrganization(authData.organization as AuthOrganization);
        }

        setIsAuthenticated(true);
        setError(null);

        // Fetch detailed lineage in background
        try {
          const meRes = await apiClient.getMe();
          if (meRes?.success && meRes?.data) {
            if (meRes.data.organization) {
              setOrganization(meRes.data.organization as AuthOrganization);
            }
            setLineage({
              current: (meRes.data.organization as AuthOrganization) || undefined,
              ancestors: (meRes.data.ancestors as AuthOrganization[]) || [],
              descendants: (meRes.data.descendants as AuthOrganization[]) || [],
              accessibleOrganizationIds:
                meRes.data.accessibleOrganizationIds ||
                (authData.organization ? [String(authData.organization.id)] : []),
              accessible_organization_ids:
                meRes.data.accessibleOrganizationIds ||
                (authData.organization ? [String(authData.organization.id)] : []),
            });
          }
        } catch {
          // Non-fatal
        }

        return authData;
      } catch (err: any) {
        const msg = err.message || "Registration failed";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      await apiClient.logout();
    } catch {
      // Graceful
    } finally {
      setUser(null);
      setOrganization(null);
      setLineage(null);
      setIsAuthenticated(false);
      setError(null);
      setIsLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        lineage,
        isAuthenticated,
        isLoading,
        error,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
