/**
 * Shared Organization & OrganizationLevel Frontend Types
 * File: src/types/organization.ts
 *
 * Centralized type definitions for ControlMap Organizations & Organization Levels UI.
 * Pure TypeScript interfaces safe for Client and Server components (no DB imports).
 */

import type {
  CreateOrganizationInput,
  UpdateOrganizationInput,
} from '../dto/organization.dto';
import type {
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
} from '../dto/organization-level.dto';

// Re-export DTO input types for clean UI consumption
export type {
  CreateOrganizationInput,
  UpdateOrganizationInput,
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
};

// ============================================================================
// Core Domain Entities
// ============================================================================

/**
 * Organization Level representation.
 * In PostgreSQL:
 * - id: SERIAL (INT4) -> returned as number by pg
 * - rank_order: INT (INT4) -> returned as number by pg
 */
export interface OrganizationLevel {
  id: number;
  level_name: string;
  rank_order: number;
  description?: string | null;
}

/**
 * Organization representation.
 * In PostgreSQL:
 * - id: BIGSERIAL (INT8) -> serialized as string in JSON by pg
 * - parent_id: BIGINT (INT8) -> serialized as string or null in JSON by pg
 * - level_id: INT (INT4) -> serialized as number by pg
 */
export interface Organization {
  id: string;
  name: string;
  code: string;
  level_id: number;
  parent_id?: string | null;
  lineage_path?: string | null;
  url_connection_name?: string | null;
  status: string;
}

// ============================================================================
// Hierarchical Tree Data Structures
// ============================================================================

/**
 * Recursive tree node extending Organization with children, level details, and tree depth.
 */
export interface OrganizationTreeNode extends Organization {
  children: OrganizationTreeNode[];
  level?: OrganizationLevel;
  depth: number;
}

// ============================================================================
// UI Status & View Modes
// ============================================================================

export type OrganizationStatus = 'Active' | 'Inactive';

export type OrganizationViewMode = 'tree' | 'table';

export type OrganizationTabType = 'hierarchy' | 'levels';

// ============================================================================
// ScalePad Integration & Health Types
// ============================================================================

export interface ScalePadHealthResponse {
  status: 'Connected' | 'Not Connected';
  connected: boolean;
  client_name?: string | null;
  reason?: string;
  details?: Record<string, unknown> | null;
}

export interface OrganizationHealthState {
  status: 'Connected' | 'Not Connected';
  connected: boolean;
  loading: boolean;
  error?: string | null;
  client_name?: string | null;
  reason?: string;
}

// ============================================================================
// Form State & Validation Types
// ============================================================================

/**
 * State of the Organization Create / Edit modal form.
 * level_id can be empty string ('') when unselected in HTML select element.
 */
export interface OrganizationFormData {
  name: string;
  code: string;
  level_id: number | '';
  parent_id: string | null;
  status: OrganizationStatus | string;
  lineage_path?: string | null;
  url_connection_name?: string;
}

/**
 * Field-level validation error messages for the Organization form.
 */
export interface OrganizationFormErrors {
  name?: string;
  code?: string;
  level_id?: string;
  parent_id?: string;
  url_connection_name?: string;
  status?: string;
  lineage_path?: string;
  general?: string;
}

/**
 * State of the Organization Level Create / Edit modal form.
 * rank_order can be empty string ('') when unselected in HTML number input.
 */
export interface OrganizationLevelFormData {
  level_name: string;
  rank_order: number | '';
  description?: string;
}

/**
 * Field-level validation error messages for the Organization Level form.
 */
export interface OrganizationLevelFormErrors {
  level_name?: string;
  rank_order?: string;
  description?: string;
  general?: string;
}

// ============================================================================
// Toolbar & Filter Types
// ============================================================================

/**
 * Search and filter parameters applied to organization views.
 */
export interface OrganizationFilterOptions {
  searchQuery: string;
  status?: OrganizationStatus | 'All';
  levelId?: number | 'All';
}

// ============================================================================
// Modal & Dialog Management States
// ============================================================================

/**
 * Active modal dialog state for creating or editing an Organization.
 */
export interface OrganizationModalState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  organization?: Organization | null;
  defaultParentId?: string | null;
}

/**
 * Active modal dialog state for creating or editing an Organization Level.
 */
export interface OrganizationLevelModalState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  level?: OrganizationLevel | null;
}

/**
 * Delete confirmation dialog state.
 */
export interface DeleteConfirmDialogState {
  isOpen: boolean;
  itemType: 'organization' | 'level';
  item: Organization | OrganizationLevel | null;
  hasChildren?: boolean;
  childCount?: number;
}
