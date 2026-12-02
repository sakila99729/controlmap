"use client";

import React, { useMemo } from "react";
import { Plus, Pencil, Trash2, Building2 } from "lucide-react";
import type {
  Organization,
  OrganizationLevel,
} from "@/types/organization";
import { LevelBadge, StatusBadge } from "@/components/ui/Badge";

export interface OrganizationTableProps {
  organizations: Organization[];
  levels: OrganizationLevel[];
  onAddSubOrg?: (parentOrg: Organization) => void;
  onEdit?: (org: Organization) => void;
  onDelete?: (org: Organization) => void;
}

/**
 * OrganizationTable: Clean tabular fallback view for organizations.
 *
 * Features:
 * - Displays Organization Name, Code, Level (Badge with Rank), Parent Organization name, Status, and ScalePad Connection.
 * - Action buttons per row: "+ Sub-org", "Edit", and "Delete".
 * - Resolves parent IDs to parent organization names (displays "— Root —" for root nodes).
 * - Full table accessibility with standard semantic markup.
 */
export const OrganizationTable: React.FC<OrganizationTableProps> = ({
  organizations = [],
  levels = [],
  onAddSubOrg,
  onEdit,
  onDelete,
}) => {
  // Map of organizations by ID for resolving parent names
  const orgMap = useMemo(() => {
    const map = new Map<string, Organization>();
    for (const org of organizations) {
      map.set(String(org.id), org);
    }
    return map;
  }, [organizations]);

  // Map of levels by ID for resolving level badges
  const levelMap = useMemo(() => {
    const map = new Map<number, OrganizationLevel>();
    for (const lvl of levels) {
      map.set(Number(lvl.id), lvl);
    }
    return map;
  }, [levels]);

  if (organizations.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-8 text-center text-gray-500">
        No organizations to display in table view.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-600">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b border-gray-200">
            <tr>
              <th scope="col" className="px-6 py-3.5 font-semibold">
                Organization
              </th>
              <th scope="col" className="px-6 py-3.5 font-semibold">
                Code
              </th>
              <th scope="col" className="px-6 py-3.5 font-semibold">
                Level
              </th>
              <th scope="col" className="px-6 py-3.5 font-semibold">
                Parent Organization
              </th>
              <th scope="col" className="px-6 py-3.5 font-semibold">
                Status
              </th>
              <th scope="col" className="px-6 py-3.5 font-semibold text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {organizations.map((org) => {
              const level = levelMap.get(Number(org.level_id));
              const parentOrg = org.parent_id ? orgMap.get(String(org.parent_id)) : null;

              return (
                <tr
                  key={org.id}
                  className="hover:bg-purple-50/40 transition-colors group"
                >
                  {/* Organization Name */}
                  <td className="px-6 py-3.5 font-medium text-gray-900 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-gray-900">{org.name}</span>
                        {org.url_connection_name && (
                          <span
                            className="text-xs text-gray-500 font-normal truncate max-w-[200px]"
                            title={org.url_connection_name}
                          >
                            {org.url_connection_name}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Organization Code */}
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    <span className="px-2 py-0.5 text-xs font-mono font-medium text-gray-600 bg-gray-100 border border-gray-200 rounded">
                      {org.code}
                    </span>
                  </td>

                  {/* Organization Level */}
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    {level ? (
                      <LevelBadge
                        levelName={level.level_name}
                        rank={level.rank_order}
                      />
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                        Level {org.level_id}
                      </span>
                    )}
                  </td>

                  {/* Parent Organization */}
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    {parentOrg ? (
                      <span className="text-gray-900 font-medium">
                        {parentOrg.name}
                      </span>
                    ) : (
                      <span className="text-gray-400 italic text-xs">
                        — Root —
                      </span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="px-6 py-3.5 whitespace-nowrap">
                    <StatusBadge status={org.status} showDot={true} />
                  </td>

                  {/* Action Triggers */}
                  <td className="px-6 py-3.5 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {onAddSubOrg && (
                        <button
                          type="button"
                          onClick={() => onAddSubOrg(org)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-md transition-colors cursor-pointer"
                          title={`Add sub-organization under ${org.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sub-org</span>
                        </button>
                      )}

                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(org)}
                          className="p-1.5 text-gray-500 hover:text-purple-700 hover:bg-purple-50 rounded-md transition-colors cursor-pointer"
                          title={`Edit ${org.name}`}
                          aria-label={`Edit ${org.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}

                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(org)}
                          className="p-1.5 text-gray-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          title={`Delete ${org.name}`}
                          aria-label={`Delete ${org.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OrganizationTable;
