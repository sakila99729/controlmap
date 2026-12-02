/**
 * Temporary Verification Harness for Milestone 1
 * File: src/lib/__scratch_verify_m1__.ts
 *
 * Imports all functions and types from @/lib/api-client and @/types/organization.
 * Tests:
 * 1. Type Assignability
 * 2. Input Payload Construction
 * 3. Mock Response Parsing
 * 4. ApiError Instantiation & Error Handling
 */

import {
  apiClient,
  ApiError,
  getOrganizations,
  getOrganization,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  getOrganizationLevels,
  getOrganizationLevel,
  createOrganizationLevel,
  updateOrganizationLevel,
  deleteOrganizationLevel,
} from './api-client';

import type {
  Organization,
  OrganizationLevel,
  OrganizationTreeNode,
  OrganizationStatus,
  OrganizationViewMode,
  OrganizationTabType,
  OrganizationFormData,
  OrganizationFormErrors,
  OrganizationLevelFormData,
  OrganizationLevelFormErrors,
  OrganizationFilterOptions,
  OrganizationModalState,
  OrganizationLevelModalState,
  DeleteConfirmDialogState,
  CreateOrganizationInput,
  UpdateOrganizationInput,
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
} from '../types/organization';

import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
} from '../dto/organization.dto';

import {
  CreateOrganizationLevelDto,
  UpdateOrganizationLevelDto,
} from '../dto/organization-level.dto';

// ============================================================================
// Section 1: Type Assignability & Interface Conformance
// ============================================================================

export function verifyTypeAssignability() {
  // 1.1 Organization entity
  const validOrg: Organization = {
    id: '1',
    name: 'Acme Corporation',
    code: 'ACME',
    level_id: 1,
    parent_id: null,
    lineage_path: '/1',
    status: 'Active',
  };

  const validChildOrg: Organization = {
    id: '2',
    name: 'Acme Engineering',
    code: 'ACME-ENG',
    level_id: 2,
    parent_id: '1',
    lineage_path: '/1/2',
    status: 'Active',
  };

  // 1.2 OrganizationLevel entity
  const validLevel: OrganizationLevel = {
    id: 1,
    level_name: 'Holding Company',
    rank_order: 1,
    description: 'Top-tier corporate entity',
  };

  const validLevelNoDesc: OrganizationLevel = {
    id: 2,
    level_name: 'Division',
    rank_order: 2,
    description: null,
  };

  // 1.3 OrganizationTreeNode entity (Recursive tree structure)
  const validTreeNode: OrganizationTreeNode = {
    ...validOrg,
    depth: 0,
    level: validLevel,
    children: [
      {
        ...validChildOrg,
        depth: 1,
        level: validLevelNoDesc,
        children: [],
      },
    ],
  };

  // OrganizationTreeNode must be assignable to Organization
  const orgFromTree: Organization = validTreeNode;

  // 1.4 UI View and Status types
  const statusActive: OrganizationStatus = 'Active';
  const statusInactive: OrganizationStatus = 'Inactive';
  const modeTree: OrganizationViewMode = 'tree';
  const modeTable: OrganizationViewMode = 'table';
  const tabHierarchy: OrganizationTabType = 'hierarchy';
  const tabLevels: OrganizationTabType = 'levels';

  // 1.5 Form Data and Validation errors
  const orgForm: OrganizationFormData = {
    name: 'New Org',
    code: 'NEW',
    level_id: '', // empty in select
    parent_id: null,
    status: 'Active',
    lineage_path: null,
  };

  const orgErrors: OrganizationFormErrors = {
    name: 'Name is required',
    code: 'Code is required',
    level_id: 'Please select a level',
    general: 'Submission failed',
  };

  const levelForm: OrganizationLevelFormData = {
    level_name: 'New Level',
    rank_order: '', // empty in number input
    description: 'A test description',
  };

  const levelErrors: OrganizationLevelFormErrors = {
    level_name: 'Level name is required',
    rank_order: 'Rank order must be a number',
  };

  // 1.6 Filter and Modal states
  const filter: OrganizationFilterOptions = {
    searchQuery: 'Acme',
    status: 'All',
    levelId: 'All',
  };

  const orgModal: OrganizationModalState = {
    isOpen: true,
    mode: 'create',
    organization: null,
    defaultParentId: '1',
  };

  const levelModal: OrganizationLevelModalState = {
    isOpen: false,
    mode: 'edit',
    level: validLevel,
  };

  const deleteDialog: DeleteConfirmDialogState = {
    isOpen: true,
    itemType: 'organization',
    item: validOrg,
    hasChildren: true,
    childCount: 1,
  };

  return {
    validOrg,
    validChildOrg,
    validLevel,
    validTreeNode,
    orgFromTree,
    statusActive,
    statusInactive,
    modeTree,
    modeTable,
    tabHierarchy,
    tabLevels,
    orgForm,
    orgErrors,
    levelForm,
    levelErrors,
    filter,
    orgModal,
    levelModal,
    deleteDialog,
  };
}

// ============================================================================
// Section 2: Input Payload Construction & Zod Schema Validation
// ============================================================================

export function verifyInputPayloads() {
  // 2.1 CreateOrganizationInput
  const createOrgPayload: CreateOrganizationInput = {
    name: 'Operations Inc',
    code: 'OPS',
    level_id: 2,
    parent_id: '1',
    lineage_path: '/1/OPS',
    status: 'Active',
  };
  const parsedCreateOrg = CreateOrganizationDto.parse(createOrgPayload);

  // 2.2 UpdateOrganizationInput (Partial)
  const updateOrgPayload: UpdateOrganizationInput = {
    name: 'Operations Global Inc',
    status: 'Inactive',
  };
  const parsedUpdateOrg = UpdateOrganizationDto.parse(updateOrgPayload);

  // 2.3 CreateOrganizationLevelInput
  const createLevelPayload: CreateOrganizationLevelInput = {
    level_name: 'Subsidiary',
    rank_order: 3,
    description: 'Third-tier subsidiary company',
  };
  const parsedCreateLevel = CreateOrganizationLevelDto.parse(createLevelPayload);

  // 2.4 UpdateOrganizationLevelInput (Partial)
  const updateLevelPayload: UpdateOrganizationLevelInput = {
    description: 'Updated description',
  };
  const parsedUpdateLevel = UpdateOrganizationLevelDto.parse(updateLevelPayload);

  return {
    parsedCreateOrg,
    parsedUpdateOrg,
    parsedCreateLevel,
    parsedUpdateLevel,
  };
}

// ============================================================================
// Section 3: ApiError Instantiation & Error Class Contract
// ============================================================================

export function verifyApiErrorClass() {
  const err400 = new ApiError(400, 'Bad Request', { error: 'Validation failed' });
  const isApiErrorInstance = err400 instanceof ApiError;
  const isErrorInstance = err400 instanceof Error;
  const hasCorrectStatus = err400.status === 400;
  const hasCorrectMessage = err400.message === 'Bad Request';
  const hasCorrectName = err400.name === 'ApiError';
  const hasCorrectData = err400.data.error === 'Validation failed';

  if (!isApiErrorInstance || !isErrorInstance || !hasCorrectStatus || !hasCorrectMessage || !hasCorrectName || !hasCorrectData) {
    throw new Error('ApiError verification failed');
  }

  return {
    isApiErrorInstance,
    isErrorInstance,
    hasCorrectStatus,
    hasCorrectMessage,
    hasCorrectName,
    hasCorrectData,
  };
}

// ============================================================================
// Section 4: Mock Response Parsing & HTTP Behavior
// ============================================================================

export async function verifyMockHttpBehaviors() {
  const originalFetch = globalThis.fetch;
  const results: Record<string, any> = {};

  try {
    // 4.1 Mock GET /organizations
    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/organizations') && init?.method === 'GET') {
        return new Response(JSON.stringify([
          {
            id: '1',
            name: 'Acme Corp',
            code: 'ACME',
            level_id: 1,
            parent_id: null,
            lineage_path: '/1',
            status: 'Active',
          },
        ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      if (url.endsWith('/api/organizations/1') && init?.method === 'GET') {
        return new Response(JSON.stringify({
          id: '1',
          name: 'Acme Corp',
          code: 'ACME',
          level_id: 1,
          parent_id: null,
          lineage_path: '/1',
          status: 'Active',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      if (url.endsWith('/api/organizations') && init?.method === 'POST') {
        const body = JSON.parse(init?.body as string);
        return new Response(JSON.stringify({
          id: '100',
          ...body,
        }), { status: 201, headers: { 'Content-Type': 'application/json' } });
      }

      if (url.endsWith('/api/organizations/1') && init?.method === 'PUT') {
        const body = JSON.parse(init?.body as string);
        return new Response(JSON.stringify({
          id: '1',
          name: body.name || 'Acme Corp',
          code: 'ACME',
          level_id: 1,
          parent_id: null,
          lineage_path: '/1',
          status: body.status || 'Active',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      // 204 No Content for DELETE
      if (url.endsWith('/api/organizations/1') && init?.method === 'DELETE') {
        return new Response(null, { status: 204 });
      }

      // Organization Levels
      if (url.endsWith('/api/organization-levels') && init?.method === 'GET') {
        return new Response(JSON.stringify([
          { id: 1, level_name: 'Holding', rank_order: 1, description: 'Top level' },
        ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      if (url.endsWith('/api/organization-levels/1') && init?.method === 'GET') {
        return new Response(JSON.stringify(
          { id: 1, level_name: 'Holding', rank_order: 1, description: 'Top level' }
        ), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      if (url.endsWith('/api/organization-levels') && init?.method === 'POST') {
        const body = JSON.parse(init?.body as string);
        return new Response(JSON.stringify({
          id: 5,
          ...body,
        }), { status: 201, headers: { 'Content-Type': 'application/json' } });
      }

      if (url.endsWith('/api/organization-levels/1') && init?.method === 'PUT') {
        const body = JSON.parse(init?.body as string);
        return new Response(JSON.stringify({
          id: 1,
          level_name: body.level_name || 'Holding',
          rank_order: body.rank_order || 1,
          description: body.description || 'Top level',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      if (url.endsWith('/api/organization-levels/1') && init?.method === 'DELETE') {
        return new Response(null, { status: 204 });
      }

      return new Response(JSON.stringify({ error: 'Not Found' }), { status: 404 });
    };

    // Test GET orgs
    const orgs = await getOrganizations();
    results.getOrganizations = Array.isArray(orgs) && orgs.length === 1 && orgs[0].id === '1';

    // Test GET single org
    const singleOrg = await getOrganization('1');
    results.getOrganization = singleOrg.id === '1' && singleOrg.name === 'Acme Corp';

    // Test POST org
    const createdOrg = await createOrganization({
      name: 'Test Org',
      code: 'TEST',
      level_id: 1,
      status: 'Active',
    });
    results.createOrganization = createdOrg.id === '100' && createdOrg.name === 'Test Org';

    // Test PUT org
    const updatedOrg = await updateOrganization('1', { name: 'Acme Updated' });
    results.updateOrganization = updatedOrg.id === '1' && updatedOrg.name === 'Acme Updated';

    // Test DELETE org (204 handling)
    const deleteRes = await deleteOrganization('1');
    results.deleteOrganization = deleteRes === null;

    // Test Levels APIs
    const levels = await getOrganizationLevels();
    results.getOrganizationLevels = Array.isArray(levels) && levels[0].id === 1;

    const singleLevel = await getOrganizationLevel(1);
    results.getOrganizationLevel = singleLevel.id === 1;

    const createdLevel = await createOrganizationLevel({
      level_name: 'New Level',
      rank_order: 5,
    });
    results.createOrganizationLevel = createdLevel.id === 5;

    const updatedLevel = await updateOrganizationLevel(1, {
      description: 'Updated desc',
    });
    results.updateOrganizationLevel = updatedLevel.description === 'Updated desc';

    const deleteLevelRes = await deleteOrganizationLevel(1);
    results.deleteOrganizationLevel = deleteLevelRes === null;

    // Test Error handling: 404 ApiError
    let caught404 = false;
    try {
      await getOrganization('999');
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 404 && e.message === 'Not Found') {
        caught404 = true;
      }
    }
    results.caught404ApiError = caught404;

    // Test Non-JSON Error fallback (e.g. 500 HTML)
    globalThis.fetch = async () => {
      return new Response('<html>Internal Error</html>', {
        status: 500,
        statusText: 'Internal Server Error',
        headers: { 'Content-Type': 'text/html' },
      });
    };

    let caught500 = false;
    try {
      await getOrganizations();
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 500 && e.message === 'Internal Server Error') {
        caught500 = true;
      }
    }
    results.caught500Fallback = caught500;

    // Test Network failure (e.g. offline)
    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch');
    };

    let caughtNetworkError = false;
    try {
      await getOrganizations();
    } catch (e: any) {
      if (!(e instanceof ApiError) && e instanceof Error && e.message === 'Failed to fetch') {
        caughtNetworkError = true;
      }
    }
    results.caughtNetworkError = caughtNetworkError;

    // Test Non-JSON 200 OK fallback
    globalThis.fetch = async () => {
      return new Response('plain text ok', {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
      });
    };
    const nonJsonRes = await apiClient.get<any>('/test');
    results.nonJson200Fallback = nonJsonRes === null;

  } finally {
    globalThis.fetch = originalFetch;
  }

  return results;
}
