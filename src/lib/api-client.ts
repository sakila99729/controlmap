/**
 * Centralized API Client Wrapper
 * File: src/lib/api-client.ts
 *
 * Implements centralized API communication for ControlMap Frontend UI.
 * Imports pure TypeScript domain types from '@/types/organization' (decoupled from DB)
 * and validation DTO input types from '@/dto/*'.
 */

import type {
  Organization,
  OrganizationLevel,
  ScalePadHealthResponse,
  OrganizationHealthState,
} from '../types/organization';
import type {
  CreateOrganizationInput,
  UpdateOrganizationInput,
} from '../dto/organization.dto';
import type {
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
} from '../dto/organization-level.dto';
import type {
  DashboardMetricsDto,
  DashboardMetricsApiResponse,
  ComplianceScoreDto,
  ComplianceScoreTrendDto,
  ComplianceScoreHistoryPointDto,
  RiskScoreDto,
  RiskScoreBreakdownDto,
  OrganizationFrameworkDto,
  FrameworkComplianceBreakdownDto,
  FrameworkAssessmentBreakdownDto,
  WorkProgressDto,
  WorkProgressEvidenceDto,
  ClientControlsDto,
  ActionItemsDto,
  ClientAssessmentsDto,
  ClientDocumentsDto,
} from '../types/dashboard-metrics';
import type { DashboardMetricsQueryInput } from '../dto/dashboard-metrics.dto';
import type {
  SafeUser,
  ApiResponse,
  AuthResponseData,
  UserMeData,
} from '../types/auth';
import type { UserRoleDto } from '../dto/role.dto';
import type {
  UserListItemDto,
  CreateUserInput,
  CreateUserRequestInput,
} from '../dto/user.dto';

export interface RegisterRequestData {
  email: string;
  password: string;
  fullName?: string;
  full_name?: string;
  organizationId?: string | number;
  organization_id?: string | number;
  role?: string;
}

export interface LoginRequestData {
  email: string;
  password: string;
}

// Re-export entity & DTO input types so UI components can import everything from @/lib/api-client
export type {
  Organization,
  OrganizationLevel,
  ScalePadHealthResponse,
  OrganizationHealthState,
  CreateOrganizationInput,
  UpdateOrganizationInput,
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
  DashboardMetricsDto,
  DashboardMetricsApiResponse,
  ComplianceScoreDto,
  ComplianceScoreTrendDto,
  ComplianceScoreHistoryPointDto,
  RiskScoreDto,
  RiskScoreBreakdownDto,
  OrganizationFrameworkDto,
  FrameworkComplianceBreakdownDto,
  FrameworkAssessmentBreakdownDto,
  WorkProgressDto,
  WorkProgressEvidenceDto,
  ClientControlsDto,
  ActionItemsDto,
  ClientAssessmentsDto,
  ClientDocumentsDto,
  DashboardMetricsQueryInput,
  SafeUser,
  ApiResponse,
  AuthResponseData,
  UserMeData,
  UserRoleDto,
  UserListItemDto,
  CreateUserInput,
  CreateUserRequestInput,
};

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export class ApiError extends Error {
  public status: number;
  public data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = 'ApiError';
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  // Normalize endpoint to ensure it starts with a slash if not a full URL
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${BASE_URL}${path}`;
  
  const headers = new Headers({
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  });

  const config: RequestInit = {
    credentials: options.credentials || 'include',
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      let errorData;
      try {
        errorData = await response.json();
      } catch (e) {
        // Fallback for non-JSON error responses
        errorData = { message: response.statusText };
      }
      throw new ApiError(
        response.status,
        errorData?.error || errorData?.message || 'An API error occurred',
        errorData
      );
    }
    
    // Check for empty body (e.g. 204 No Content)
    if (response.status === 204) {
      return null as any;
    }

    // Try to parse JSON response
    try {
      return await response.json();
    } catch (e) {
      // If response is not JSON, returning text or null depending on your API
      return null as any;
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new Error(error instanceof Error ? error.message : 'Network request failed');
  }
}

// ==========================================
// Authentication APIs
// ==========================================

export const register = (
  data: RegisterRequestData
): Promise<ApiResponse<AuthResponseData>> =>
  request<ApiResponse<AuthResponseData>>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
    credentials: 'include',
  });

export const login = (
  data: LoginRequestData
): Promise<ApiResponse<AuthResponseData>> =>
  request<ApiResponse<AuthResponseData>>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
    credentials: 'include',
  });

export const getMe = (): Promise<ApiResponse<UserMeData>> =>
  request<ApiResponse<UserMeData>>('/auth/me', {
    method: 'GET',
    credentials: 'include',
  });

export const logout = async (): Promise<ApiResponse<void>> => {
  try {
    const res = await request<ApiResponse<void>>('/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    return res || { success: true, message: 'Logged out successfully' };
  } catch (error) {
    // If backend endpoint is 404 or fails, gracefully return success for client session cleanup
    return { success: true, message: 'Logged out successfully' };
  }
};

// ==========================================
// API Endpoints
// ==========================================

// Organization APIs
export const getOrganizations = (): Promise<Organization[]> => 
  apiClient.get<Organization[]>('/organizations');

export const getOrganization = (id: string): Promise<Organization> => 
  apiClient.get<Organization>(`/organizations/${id}`);

export const createOrganization = (data: CreateOrganizationInput): Promise<Organization> => 
  apiClient.post<Organization>('/organizations', data);

export const updateOrganization = (id: string, data: UpdateOrganizationInput): Promise<Organization> => 
  apiClient.put<Organization>(`/organizations/${id}`, data);

export const deleteOrganization = (id: string): Promise<void> => 
  apiClient.delete<void>(`/organizations/${id}`);

// ScalePad Health APIs
export async function getOrganizationScalePadHealth(id: string): Promise<ScalePadHealthResponse> {
  return apiClient.get<ScalePadHealthResponse>(`/organizations/${id}/scalepad-health`);
}

// Alias for getOrganizationScalePadHealth
export const getOrganizationHealth = getOrganizationScalePadHealth;

// Organization Levels APIs
export const getOrganizationLevels = (): Promise<OrganizationLevel[]> => 
  apiClient.get<OrganizationLevel[]>('/organization-levels');

export const getOrganizationLevel = (id: string | number): Promise<OrganizationLevel> => 
  apiClient.get<OrganizationLevel>(`/organization-levels/${id}`);

export const createOrganizationLevel = (data: CreateOrganizationLevelInput): Promise<OrganizationLevel> => 
  apiClient.post<OrganizationLevel>('/organization-levels', data);

export const updateOrganizationLevel = (id: string | number, data: UpdateOrganizationLevelInput): Promise<OrganizationLevel> => 
  apiClient.put<OrganizationLevel>(`/organization-levels/${id}`, data);

export const deleteOrganizationLevel = (id: string | number): Promise<void> => 
  apiClient.delete<void>(`/organization-levels/${id}`);

// Dashboard Metrics APIs
export async function getDashboardMetrics(
  organizationId: string | number
): Promise<DashboardMetricsDto> {
  const response = await apiClient.get<DashboardMetricsApiResponse>(
    `/dashboard/metrics?organizationId=${organizationId}`
  );
  if (!response?.success || !response?.data) {
    throw new Error(response?.error || 'Failed to fetch dashboard metrics');
  }
  return response.data;
}

// Roles APIs
export const getRoles = (): Promise<ApiResponse<UserRoleDto[]>> =>
  request<ApiResponse<UserRoleDto[]>>('/roles', { method: 'GET' });

// Users APIs
export const getUsers = (
  organizationId?: string | number
): Promise<ApiResponse<UserListItemDto[]>> => {
  const query =
    organizationId !== undefined && organizationId !== null && String(organizationId).trim() !== ''
      ? `?organizationId=${encodeURIComponent(String(organizationId).trim())}`
      : '';
  return request<ApiResponse<UserListItemDto[]>>(`/users${query}`, { method: 'GET' });
};

export const createUser = (
  data: CreateUserInput
): Promise<ApiResponse<UserListItemDto>> =>
  request<ApiResponse<UserListItemDto>>('/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const apiClient = {
  get: <T>(endpoint: string, options?: Omit<RequestInit, 'method' | 'body'>) => 
    request<T>(endpoint, { ...options, method: 'GET' }),
    
  post: <T>(endpoint: string, data: any, options?: Omit<RequestInit, 'method' | 'body'>) => 
    request<T>(endpoint, { ...options, method: 'POST', body: JSON.stringify(data) }),
    
  put: <T>(endpoint: string, data: any, options?: Omit<RequestInit, 'method' | 'body'>) => 
    request<T>(endpoint, { ...options, method: 'PUT', body: JSON.stringify(data) }),
    
  delete: <T>(endpoint: string, options?: Omit<RequestInit, 'method' | 'body'>) => 
    request<T>(endpoint, { ...options, method: 'DELETE' }),

  register,
  login,
  getMe,
  logout,
  getOrganizations,
  getOrganization,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  getOrganizationScalePadHealth,
  getOrganizationHealth,
  getOrganizationLevels,
  getOrganizationLevel,
  createOrganizationLevel,
  updateOrganizationLevel,
  deleteOrganizationLevel,
  getDashboardMetrics,
  getRoles,
  getUsers,
  createUser,
};



