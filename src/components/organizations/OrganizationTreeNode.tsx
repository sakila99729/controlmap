"use client";

import React from "react";
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import type {
  Organization,
  OrganizationTreeNode as OrganizationTreeNodeType,
  OrganizationHealthState,
} from "@/types/organization";
import { LevelBadge, StatusBadge, ConnectionBadge } from "@/components/ui/Badge";

export interface OrganizationTreeNodeProps {
  node: OrganizationTreeNodeType;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onAddSubOrg: (parentOrg: Organization) => void;
  onEdit: (org: Organization) => void;
  onDelete: (org: Organization) => void;
}

/**
 * OrganizationTreeNode: Recursive hierarchical row component
 *
 * Features:
 * - Visual indentation calculated as `depth * 28px` with vertical connector guide lines
 * - Expand/collapse chevron toggle for nodes with children, leaf bullet for childless nodes
 * - Organization name, code badge [CODE], LevelBadge (rank & name), StatusBadge (Active/Inactive with dot)
 * - Hover actions: "+ Sub-org" button, Edit button, and Delete button
 * - Clean responsive layout with truncate support and accessible ARIA attributes
 */
export const OrganizationTreeNode: React.FC<OrganizationTreeNodeProps> = ({
  node,
  expandedIds,
  onToggleExpand,
  onAddSubOrg,
  onEdit,
  onDelete,
}) => {
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const isExpanded = expandedIds.has(node.id);
  const depth = node.depth || 0;

  return (
    <div className="flex flex-col select-none" role="treeitem" aria-expanded={hasChildren ? isExpanded : undefined}>
      {/* Node Row Container */}
      <div
        className="group relative flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-purple-50/50 transition-colors border border-transparent hover:border-purple-100"
        style={{ paddingLeft: `${depth * 28 + 12}px` }}
      >
        {/* Visual Connector Lines for Depth > 0 */}
        {depth > 0 && (
          <>
            {/* Vertical guide lines for each ancestor level */}
            {Array.from({ length: depth }).map((_, idx) => (
              <span
                key={idx}
                className="absolute top-0 bottom-0 w-px bg-gray-200"
                style={{ left: `${idx * 28 + 24}px` }}
                aria-hidden="true"
              />
            ))}

            {/* Horizontal branch line connecting parent vertical guide to this node */}
            <span
              className="absolute top-1/2 h-px bg-gray-200 -translate-y-1/2"
              style={{
                left: `${(depth - 1) * 28 + 24}px`,
                width: "16px",
              }}
              aria-hidden="true"
            />
          </>
        )}

        {/* Left Section: Chevron/Leaf, Name, Code, Badges */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-3">
          {/* Expand/Collapse Toggle Button or Leaf Bullet */}
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand(node.id);
              }}
              aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              className="p-1 -ml-1 text-gray-500 hover:text-purple-700 hover:bg-purple-100/70 rounded-md transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500 shrink-0"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 text-gray-700" aria-hidden="true" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-700" aria-hidden="true" />
              )}
            </button>
          ) : (
            <span
              className="w-4 h-4 -ml-1 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
            </span>
          )}

          {/* Org Name */}
          <span
            className="font-semibold text-gray-900 text-sm truncate max-w-[240px] sm:max-w-[320px] md:max-w-[420px]"
            title={node.url_connection_name ? `${node.name} (${node.url_connection_name})` : node.name}
          >
            {node.name}
          </span>

          {/* Code Badge */}
          <span className="px-2 py-0.5 text-[11px] font-mono font-medium text-gray-600 bg-gray-100 border border-gray-200 rounded shrink-0">
            [{node.code}]
          </span>

          {/* Level Badge */}
          <div className="shrink-0">
            {node.level ? (
              <LevelBadge
                levelName={node.level.level_name}
                rank={node.level.rank_order}
              />
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                Level {node.level_id}
              </span>
            )}
          </div>

          {/* Status Badge */}
          <div className="shrink-0">
            <StatusBadge status={node.status} showDot={true} />
          </div>

          {/* Collapsed Children Pill Indicator */}
          {hasChildren && !isExpanded && (
            <span
              onClick={() => onToggleExpand(node.id)}
              className="text-[11px] font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-0.5 rounded-full border border-purple-200 cursor-pointer transition-colors shrink-0"
              title="Click to expand child organizations"
            >
              {node.children.length} {node.children.length === 1 ? "sub-org" : "sub-orgs"}
            </span>
          )}
        </div>

        {/* Right Section: Hover Action Buttons */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity shrink-0 ml-2">
          {/* + Sub-org Button */}
          <button
            type="button"
            onClick={() => onAddSubOrg(node)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-md transition-colors cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
            title={`Add child organization under ${node.name}`}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sub-org</span>
          </button>

          {/* Edit Button */}
          <button
            type="button"
            onClick={() => onEdit(node)}
            className="p-1.5 text-gray-500 hover:text-purple-700 hover:bg-purple-100/70 rounded-md transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500"
            title={`Edit ${node.name}`}
            aria-label={`Edit ${node.name}`}
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Delete Button */}
          <button
            type="button"
            onClick={() => onDelete(node)}
            className="p-1.5 text-gray-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-500"
            title={`Delete ${node.name}`}
            aria-label={`Delete ${node.name}`}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Recursive Children Container */}
      {hasChildren && isExpanded && (
        <div className="space-y-0.5 mt-0.5" role="group">
          {node.children.map((child) => (
            <OrganizationTreeNode
              key={child.id}
              node={child}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onAddSubOrg={onAddSubOrg}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default OrganizationTreeNode;
