"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  X,
  Plus,
  FolderTree,
  Table as TableIcon,
  ChevronsDown,
  ChevronsUp,
  Building2,
  Filter,
} from "lucide-react";
import type {
  Organization,
  OrganizationLevel,
  OrganizationViewMode,
} from "@/types/organization";
import {
  buildOrganizationTree,
  filterOrganizationTree,
  getAllNodeIds,
} from "./utils/tree-builder";
import OrganizationTreeNode from "./OrganizationTreeNode";
import OrganizationTable from "./OrganizationTable";

export interface OrganizationTreeProps {
  organizations: Organization[];
  levels: OrganizationLevel[];
  isLoading?: boolean;
  onAddOrganization?: (defaultParentId?: string | null) => void;
  onAddSubOrganization?: (parentOrg: Organization) => void;
  onEditOrganization?: (org: Organization) => void;
  onDeleteOrganization?: (org: Organization) => void;
  onRefresh?: () => Promise<any> | void;
  viewMode?: OrganizationViewMode;
  onViewModeChange?: (mode: OrganizationViewMode) => void;
}

/**
 * OrganizationTree: Main container component for viewing and managing organizations.
 *
 * Features:
 * - Pure tree builder engine integration with recursive tree nodes
 * - Interactive toolbar:
 *   - Search input (case-insensitive name & code filter)
 *   - Status filter dropdown (All, Active, Inactive)
 *   - Level filter dropdown (All or specific Level rank/name)
 *   - Expand All / Collapse All buttons
 *   - View Mode Toggle (Tree View vs Table View)
 * - Auto-expansion of ancestor nodes when searching or filtering
 * - Graceful empty states for empty database and 0 search results
 * - Animated loading skeleton states
 */
export const OrganizationTree: React.FC<OrganizationTreeProps> = ({
  organizations = [],
  levels = [],
  isLoading = false,
  onAddOrganization,
  onAddSubOrganization,
  onEditOrganization,
  onDeleteOrganization,
  onRefresh,
  viewMode: controlledViewMode,
  onViewModeChange,
}) => {
  // 1. View Mode state (controlled or uncontrolled)
  const [internalViewMode, setInternalViewMode] = useState<OrganizationViewMode>("tree");
  const currentViewMode = controlledViewMode ?? internalViewMode;

  const handleViewModeChange = (mode: OrganizationViewMode) => {
    if (onViewModeChange) {
      onViewModeChange(mode);
    } else {
      setInternalViewMode(mode);
    }
  };

  // 2. Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [levelFilter, setLevelFilter] = useState<number | "All">("All");

  // 3. Tree construction (memoized)
  const fullTree = useMemo(() => {
    return buildOrganizationTree(organizations, levels);
  }, [organizations, levels]);

  // 4. Filtered tree calculation & ancestor resolution
  const { filteredTree, matchingAncestorIds, matchCount } = useMemo(() => {
    return filterOrganizationTree(fullTree, searchQuery, statusFilter, levelFilter);
  }, [fullTree, searchQuery, statusFilter, levelFilter]);

  // 5. Expanded nodes state
  // Initial state expands all root nodes
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const initialRoots = new Set<string>();
    for (const root of fullTree) {
      initialRoots.add(root.id);
    }
    return initialRoots;
  });

  // Keep expanded set updated when full tree changes
  useEffect(() => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      for (const root of fullTree) {
        if (!prev.has(root.id)) {
          next.add(root.id);
        }
      }
      return next;
    });
  }, [fullTree]);

  // Auto-expand ancestors of matching items when searching or filtering
  useEffect(() => {
    if (matchingAncestorIds.size > 0) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        for (const ancId of matchingAncestorIds) {
          next.add(ancId);
        }
        return next;
      });
    }
  }, [matchingAncestorIds]);

  // Expand / Collapse Handlers
  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    const allIds = getAllNodeIds(fullTree);
    setExpandedIds(allIds);
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setLevelFilter("All");
  };

  // Check if any filter is active
  const isFilteringActive =
    searchQuery.trim().length > 0 || statusFilter !== "All" || levelFilter !== "All";

  // Flat filtered organizations for Table view
  const flatFilteredOrganizations = useMemo(() => {
    if (!isFilteringActive) return organizations;

    const query = searchQuery.trim().toLowerCase();
    return organizations.filter((org) => {
      if (query) {
        const matchName = org.name.toLowerCase().includes(query);
        const matchCode = org.code.toLowerCase().includes(query);
        const matchUrl = org.url_connection_name?.toLowerCase().includes(query) ?? false;
        if (!matchName && !matchCode && !matchUrl) return false;
      }
      if (statusFilter !== "All" && org.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (levelFilter !== "All" && Number(org.level_id) !== Number(levelFilter)) {
        return false;
      }
      return true;
    });
  }, [organizations, searchQuery, statusFilter, levelFilter, isFilteringActive]);

  // Callbacks for action triggers
  const handleAddSubOrg = (parentOrg: Organization) => {
    if (onAddSubOrganization) {
      onAddSubOrganization(parentOrg);
    } else if (onAddOrganization) {
      onAddOrganization(parentOrg.id);
    }
  };

  const handleEdit = (org: Organization) => {
    if (onEditOrganization) {
      onEditOrganization(org);
    }
  };

  const handleDelete = (org: Organization) => {
    if (onDeleteOrganization) {
      onDeleteOrganization(org);
    }
  };

  return (
    <div className="space-y-4">
      {/* ========================================================================= */}
      {/* 1. Main Toolbar & Filter Bar                                              */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left Controls: Search Bar & Filters */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <Search className="w-4 h-4" aria-hidden="true" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search organizations or code..."
                className="w-full pl-9 pr-8 py-2 bg-blue-50/60 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors"
                aria-label="Search organizations"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Status Filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="py-2 pl-3 pr-8 bg-blue-50/60 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors cursor-pointer"
                aria-label="Filter by status"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Level Filter */}
            {levels.length > 0 && (
              <div className="relative">
                <select
                  value={levelFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLevelFilter(val === "All" ? "All" : Number(val));
                  }}
                  className="py-2 pl-3 pr-8 bg-blue-50/60 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors cursor-pointer"
                  aria-label="Filter by level"
                >
                  <option value="All">All Levels</option>
                  {levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.level_name} (Rank {lvl.rank_order})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Clear Filters Reset Button */}
            {isFilteringActive && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-2.5 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-50 rounded-md border border-purple-200 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Right Controls: Expand/Collapse, View Toggle, Add Button */}
          <div className="flex items-center gap-2 self-end lg:self-center shrink-0">
            {/* Expand / Collapse All (only visible in Tree view) */}
            {currentViewMode === "tree" && (
              <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg border border-gray-200">
                <button
                  type="button"
                  onClick={handleExpandAll}
                  className="px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded transition-colors flex items-center gap-1 cursor-pointer"
                  title="Expand all tree branches"
                >
                  <ChevronsDown className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Expand All</span>
                </button>
                <button
                  type="button"
                  onClick={handleCollapseAll}
                  className="px-2 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-white rounded transition-colors flex items-center gap-1 cursor-pointer"
                  title="Collapse all tree branches"
                >
                  <ChevronsUp className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Collapse All</span>
                </button>
              </div>
            )}

            {/* View Mode Toggle (Tree vs Table) */}
            <div className="flex items-center bg-gray-100 p-0.5 rounded-lg border border-gray-200">
              <button
                type="button"
                onClick={() => handleViewModeChange("tree")}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer ${
                  currentViewMode === "tree"
                    ? "bg-white text-purple-700 shadow-2xs font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                }`}
                aria-label="Tree view"
              >
                <FolderTree className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tree</span>
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange("table")}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer ${
                  currentViewMode === "table"
                    ? "bg-white text-purple-700 shadow-2xs font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                }`}
                aria-label="Table view"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>

            {/* Primary Add Organization Button */}
            {onAddOrganization && (
              <button
                type="button"
                onClick={() => onAddOrganization(null)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-purple-700 hover:bg-purple-800 text-white text-sm font-medium rounded-lg shadow-xs transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
              >
                <Plus className="w-4 h-4" />
                <span>Add Organization</span>
              </button>
            )}
          </div>
        </div>

        {/* Stats & Summary Bar */}
        <div className="flex items-center justify-between text-xs text-gray-500 pt-1 border-t border-gray-100">
          <div>
            {isFilteringActive ? (
              <span>
                Found <strong className="text-gray-800">{matchCount}</strong> matching{" "}
                {matchCount === 1 ? "organization" : "organizations"} of {organizations.length} total
              </span>
            ) : (
              <span>
                Total <strong className="text-gray-800">{organizations.length}</strong> organizations across{" "}
                <strong className="text-gray-800">{fullTree.length}</strong> root{" "}
                {fullTree.length === 1 ? "hierarchy" : "hierarchies"}
              </span>
            )}
          </div>

          {currentViewMode === "tree" && (
            <div className="text-gray-400">
              Hover over an organization to add sub-org, edit, or delete
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. Main Content Area (Tree or Table View)                                 */}
      {/* ========================================================================= */}
      {isLoading ? (
        /* Loading Skeleton */
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-6 space-y-4 animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-10 bg-gray-100 rounded-lg flex items-center px-4"
                style={{ marginLeft: `${(i % 3) * 28}px` }}
              >
                <div className="w-4 h-4 bg-gray-200 rounded mr-3" />
                <div className="w-32 h-4 bg-gray-200 rounded mr-3" />
                <div className="w-16 h-4 bg-gray-200 rounded mr-3" />
                <div className="w-20 h-4 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      ) : organizations.length === 0 ? (
        /* Empty State: No organizations exist */
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-purple-50 text-purple-600 mx-auto flex items-center justify-center mb-4">
            <Building2 className="w-8 h-8" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">No organizations yet</h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            Get started by creating the first root organization to establish your company structure.
          </p>
          {onAddOrganization && (
            <button
              type="button"
              onClick={() => onAddOrganization(null)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white text-sm font-medium rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Root Organization</span>
            </button>
          )}
        </div>
      ) : isFilteringActive && filteredTree.length === 0 ? (
        /* Empty State: Filters returned no matches */
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-12 text-center">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 mx-auto flex items-center justify-center mb-3">
            <Filter className="w-7 h-7" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 mb-1">No matching organizations</h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-5">
            No organizations matched your current search query or filter selection.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-4 py-2 text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors cursor-pointer"
          >
            Clear All Filters
          </button>
        </div>
      ) : currentViewMode === "table" ? (
        /* Table View */
        <OrganizationTable
          organizations={flatFilteredOrganizations}
          levels={levels}
          onAddSubOrg={handleAddSubOrg}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      ) : (
        /* Tree View */
        <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-4 sm:p-5">
          <div className="space-y-1" role="tree" aria-label="Organization hierarchy">
            {filteredTree.map((rootNode) => (
              <OrganizationTreeNode
                key={rootNode.id}
                node={rootNode}
                expandedIds={expandedIds}
                onToggleExpand={handleToggleExpand}
                onAddSubOrg={handleAddSubOrg}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationTree;
