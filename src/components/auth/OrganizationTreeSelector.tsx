"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Organization,
  OrganizationLevel,
  OrganizationTreeNode,
} from "@/types/organization";
import {
  buildOrganizationTree,
  filterOrganizationTree,
  getAllNodeIds,
  getAncestorIds,
} from "@/components/organizations/utils/tree-builder";
import { apiClient } from "@/lib/api-client";

export interface OrganizationTreeSelectorProps {
  value?: string | number | null;
  selectedId?: string | number | null;
  selectedIds?: (string | number)[];
  multiSelect?: boolean;
  onChange?: (id: string, organization?: Organization) => void;
  onSelect?: (id: string, organization?: Organization) => void;
  onChangeMultiple?: (ids: string[], organizations?: Organization[]) => void;
  organizations?: Organization[];
  levels?: OrganizationLevel[];
  disabled?: boolean;
  error?: string;
  className?: string;
}

export default function OrganizationTreeSelector({
  value,
  selectedId,
  selectedIds,
  multiSelect = false,
  onChange,
  onSelect,
  onChangeMultiple,
  organizations: initialOrgs,
  levels: initialLevels,
  disabled = false,
  error,
  className = "",
}: OrganizationTreeSelectorProps) {
  const currentSelectedId = useMemo(() => {
    const val = value !== undefined && value !== null ? value : selectedId;
    return val !== undefined && val !== null ? String(val) : "";
  }, [value, selectedId]);

  const [organizations, setOrganizations] = useState<Organization[]>(
    initialOrgs || []
  );
  const [levels, setLevels] = useState<OrganizationLevel[]>(
    initialLevels || []
  );

  // Selected IDs set for both single and multi-select modes
  const selectedIdSet = useMemo(() => {
    if (multiSelect && selectedIds) {
      return new Set(selectedIds.map(String));
    }
    return currentSelectedId ? new Set([currentSelectedId]) : new Set<string>();
  }, [multiSelect, selectedIds, currentSelectedId]);
  const [isLoading, setIsLoading] = useState<boolean>(
    !initialOrgs || initialOrgs.length === 0
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedNodeIds, setExpandedNodeIds] = useState<Set<string>>(
    new Set<string>()
  );

  // Fetch organizations and levels if not provided via props
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      if (initialOrgs && initialOrgs.length > 0) {
        setOrganizations(initialOrgs);
        if (initialLevels && initialLevels.length > 0) {
          setLevels(initialLevels);
        }
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError(null);
      try {
        const [orgsData, levelsData] = await Promise.all([
          apiClient.getOrganizations().catch(() => [] as Organization[]),
          apiClient.getOrganizationLevels().catch(() => [] as OrganizationLevel[]),
        ]);

        if (isMounted) {
          setOrganizations(orgsData || []);
          setLevels(levelsData || []);
        }
      } catch (err: any) {
        if (isMounted) {
          setLoadError(err.message || "Failed to load organizations");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [initialOrgs, initialLevels]);

  // Build root hierarchical tree
  const fullTree = useMemo(() => {
    return buildOrganizationTree(organizations, levels);
  }, [organizations, levels]);

  // Expand ancestors of the currently selected organization or expand roots by default
  useEffect(() => {
    if (organizations.length === 0) return;

    setExpandedNodeIds((prev) => {
      const next = new Set(prev);
      // Auto-expand root nodes initially if nothing is expanded
      if (next.size === 0) {
        for (const root of fullTree) {
          next.add(root.id);
        }
      }
      // If an organization is selected, make sure all its ancestors are expanded
      if (currentSelectedId) {
        const ancestorIds = getAncestorIds(
          new Set([currentSelectedId]),
          organizations
        );
        for (const ancId of ancestorIds) {
          next.add(ancId);
        }
      }
      return next;
    });
  }, [fullTree, organizations, currentSelectedId]);

  // Filter tree based on search query
  const { filteredTree, matchingAncestorIds, matchCount } = useMemo(() => {
    return filterOrganizationTree(fullTree, searchQuery.trim());
  }, [fullTree, searchQuery]);

  // Automatically expand matching ancestor paths when search query is active
  useEffect(() => {
    if (searchQuery.trim().length > 0 && matchingAncestorIds.size > 0) {
      setExpandedNodeIds((prev) => {
        const next = new Set(prev);
        for (const id of matchingAncestorIds) {
          next.add(id);
        }
        return next;
      });
    }
  }, [searchQuery, matchingAncestorIds]);

  const toggleExpand = useCallback((nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodeIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const handleExpandAll = useCallback(() => {
    const allIds = getAllNodeIds(fullTree);
    setExpandedNodeIds(allIds);
  }, [fullTree]);

  const handleCollapseAll = useCallback(() => {
    setExpandedNodeIds(new Set());
  }, []);

  const allOrgIds = useMemo(() => organizations.map((o) => String(o.id)), [organizations]);
  const isAllSelected = multiSelect && allOrgIds.length > 0 && allOrgIds.every((id) => selectedIdSet.has(id));
  const isPartiallySelected = multiSelect && !isAllSelected && allOrgIds.some((id) => selectedIdSet.has(id));

  const handleSelectNode = useCallback(
    (node: OrganizationTreeNode) => {
      if (disabled) return;
      if (multiSelect) {
        const nextSet = new Set(selectedIdSet);
        if (nextSet.has(node.id)) {
          nextSet.delete(node.id);
        } else {
          nextSet.add(node.id);
        }
        const nextIds = Array.from(nextSet);
        const selectedEntities = organizations.filter((o) => nextSet.has(String(o.id)));
        onChangeMultiple?.(nextIds, selectedEntities);
        onChange?.(nextIds[0] || "", selectedEntities[0]);
        onSelect?.(nextIds[0] || "", selectedEntities[0]);
      } else {
        onSelect?.(node.id, node);
        onChange?.(node.id, node);
      }
    },
    [disabled, multiSelect, selectedIdSet, organizations, onChangeMultiple, onSelect, onChange]
  );

  const handleToggleSelectAll = useCallback(() => {
    if (disabled || !multiSelect) return;
    if (isAllSelected) {
      onChangeMultiple?.([], []);
      onChange?.("", undefined);
      onSelect?.("", undefined);
    } else {
      onChangeMultiple?.(allOrgIds, organizations);
      onChange?.(allOrgIds[0] || "", organizations[0]);
      onSelect?.(allOrgIds[0] || "", organizations[0]);
    }
  }, [disabled, multiSelect, isAllSelected, allOrgIds, organizations, onChangeMultiple, onChange, onSelect]);

  // Find currently selected organization entity
  const selectedOrg = useMemo(() => {
    if (!currentSelectedId) return null;
    return organizations.find((o) => String(o.id) === currentSelectedId) || null;
  }, [organizations, currentSelectedId]);

  // Recursive tree node renderer
  const renderTreeNode = (node: OrganizationTreeNode) => {
    const isSelected = selectedIdSet.has(node.id);
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const isExpanded = expandedNodeIds.has(node.id) || (searchQuery.trim().length > 0 && matchingAncestorIds.has(node.id));

    const levelBadgeText =
      node.level?.level_name || (node.level_id ? `Level ${node.level_id}` : "");

    return (
      <div key={node.id} className="flex flex-col">
        <div
          role="treeitem"
          aria-selected={isSelected}
          aria-expanded={hasChildren ? isExpanded : undefined}
          tabIndex={disabled ? -1 : 0}
          onClick={() => handleSelectNode(node)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleSelectNode(node);
            }
          }}
          style={{ paddingLeft: `${node.depth * 20 + 8}px` }}
          className={`flex items-center justify-between py-2.5 pr-3 rounded-lg cursor-pointer transition-colors text-sm my-0.5 select-none ${
            disabled ? "opacity-50 cursor-not-allowed" : ""
          } ${
            isSelected
              ? "bg-purple-100 text-purple-900 border border-purple-600 font-semibold shadow-xs ring-1 ring-purple-600"
              : "hover:bg-purple-50 text-gray-800 border border-transparent"
          }`}
        >
          <div className="flex items-center min-w-0 space-x-2">
            {/* Expand / Collapse toggle button */}
            {hasChildren ? (
              <button
                type="button"
                onClick={(e) => toggleExpand(node.id, e)}
                disabled={disabled}
                className="w-5 h-5 flex items-center justify-center text-gray-500 hover:text-purple-700 rounded focus:outline-none focus:ring-1 focus:ring-purple-400"
                aria-label={isExpanded ? "Collapse branch" : "Expand branch"}
              >
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    isExpanded ? "rotate-90 text-purple-700" : "text-gray-400"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ) : (
              <span className="w-5 h-5 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
              </span>
            )}

            {/* Selection indicator icon */}
            {multiSelect ? (
              <div
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? "border-purple-600 bg-purple-600 text-white"
                    : "border-gray-300 bg-white"
                }`}
                aria-hidden="true"
              >
                {isSelected && (
                  <svg
                    className="w-3 h-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
            ) : (
              <div
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  isSelected
                    ? "border-purple-600 bg-purple-700"
                    : "border-gray-300 bg-white"
                }`}
              >
                {isSelected && (
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </div>
            )}

            {/* Organization Name & Code */}
            <span className="truncate font-medium">{node.name}</span>
            <span
              className={`text-xs font-mono shrink-0 ${
                isSelected ? "text-purple-700" : "text-gray-400"
              }`}
            >
              ({node.code})
            </span>
          </div>

          {/* Level Badge */}
          {levelBadgeText && (
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 font-medium ml-2 ${
                isSelected
                  ? "bg-purple-200 text-purple-900 border border-purple-300"
                  : "bg-gray-100 text-gray-600 border border-gray-200"
              }`}
            >
              {levelBadgeText}
            </span>
          )}
        </div>

        {/* Children Sub-branch */}
        {hasChildren && isExpanded && (
          <div className="flex flex-col">
            {node.children.map((child) => renderTreeNode(child))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Multi-select Header Controls */}
      {multiSelect && (
        <div className="flex items-center justify-between p-2.5 bg-purple-50/80 border border-purple-200 rounded-lg text-xs">
          <label className="flex items-center space-x-2 cursor-pointer font-medium text-gray-800 select-none">
            <input
              type="checkbox"
              checked={isAllSelected}
              ref={(el) => {
                if (el) el.indeterminate = isPartiallySelected;
              }}
              onChange={handleToggleSelectAll}
              disabled={disabled || organizations.length === 0}
              className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500 cursor-pointer"
            />
            <span className="font-semibold text-purple-950">Select All Organizations ({organizations.length})</span>
          </label>
          <span className="text-purple-700 font-semibold bg-white px-2 py-0.5 rounded border border-purple-200 shadow-2xs">
            {selectedIdSet.size} of {organizations.length} selected
          </span>
        </div>
      )}

      {/* Search Bar & Quick Controls */}
      <div className="flex items-center space-x-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg
              className="w-4 h-4 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={disabled || isLoading}
            placeholder="Search hierarchy by name or code..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-blue-50 border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white text-gray-900 placeholder-gray-400 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Tree expand / collapse actions */}
        <div className="flex items-center space-x-1 shrink-0">
          <button
            type="button"
            onClick={handleExpandAll}
            disabled={disabled || isLoading || fullTree.length === 0}
            className="px-2 py-1.5 text-xs text-purple-700 hover:text-purple-900 hover:bg-purple-50 rounded font-medium transition-colors"
            title="Expand All Nodes"
          >
            Expand All
          </button>
          <span className="text-gray-300">|</span>
          <button
            type="button"
            onClick={handleCollapseAll}
            disabled={disabled || isLoading || fullTree.length === 0}
            className="px-2 py-1.5 text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded font-medium transition-colors"
            title="Collapse All Nodes"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Tree View Container */}
      <div
        role="tree"
        aria-label="Organization hierarchy selector"
        className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-2 bg-white shadow-inner focus:outline-none focus:ring-1 focus:ring-purple-400"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-2 text-gray-500">
            <svg
              className="w-5 h-5 animate-spin text-purple-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
            <span className="text-xs">Loading organizational hierarchy...</span>
          </div>
        ) : loadError ? (
          <div className="p-4 text-center text-xs text-red-600 space-y-1">
            <p>Failed to load organizations.</p>
            <p className="text-gray-500">{loadError}</p>
          </div>
        ) : filteredTree.length === 0 ? (
          <div className="py-8 text-center text-xs text-gray-500">
            {searchQuery
              ? `No organizations match "${searchQuery}".`
              : "No organizations available."}
          </div>
        ) : (
          <div className="flex flex-col">
            {filteredTree.map((rootNode) => renderTreeNode(rootNode))}
          </div>
        )}
      </div>

      {/* Selected Organization Indicator */}
      <div className="flex items-center justify-between text-xs text-gray-600 px-1">
        {multiSelect ? (
          <div className="flex items-center space-x-1.5 truncate">
            <span className="text-gray-500">Selected:</span>
            <span className="font-semibold text-purple-900 truncate">
              {isAllSelected
                ? "All Organizations (Full System Access)"
                : selectedIdSet.size > 0
                ? `${selectedIdSet.size} Organization(s) selected`
                : "None selected (check organizations above)"}
            </span>
          </div>
        ) : selectedOrg ? (
          <div className="flex items-center space-x-1.5 truncate">
            <span className="text-gray-500">Selected Branch:</span>
            <span className="font-semibold text-purple-900 truncate">
              {selectedOrg.name} ({selectedOrg.code})
            </span>
          </div>
        ) : (
          <span className="text-gray-400 italic">
            Click an organization branch to assign your account
          </span>
        )}
        {searchQuery.trim().length > 0 && (
          <span className="text-gray-400 shrink-0">
            {matchCount} {matchCount === 1 ? "match" : "matches"}
          </span>
        )}
      </div>

      {/* Validation Error Message */}
      {error && <p className="text-xs text-red-600 font-medium px-1">{error}</p>}
    </div>
  );
}
