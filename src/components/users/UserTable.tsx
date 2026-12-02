"use client";

import React from "react";
import type { UserListItemDto } from "@/lib/api-client";
import { Badge, StatusBadge } from "@/components/ui/Badge";

export interface UserTableProps {
  users: UserListItemDto[];
  isLoading?: boolean;
}

/**
 * Extracts initials (up to 2 characters) from full name or email for user avatar.
 */
function getInitials(name?: string, email?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && email.trim()) {
    return email.slice(0, 2).toUpperCase();
  }
  return "U";
}

/**
 * Safely resolves role display name from user object.
 */
function resolveRoleName(user: UserListItemDto): string {
  if (user.role_name && String(user.role_name).trim()) {
    return String(user.role_name).trim();
  }
  if (user.roleName && String(user.roleName).trim()) {
    return String(user.roleName).trim();
  }
  if (user.role && typeof user.role === "string" && user.role.trim()) {
    return user.role.trim();
  }
  if (user.role_details?.name) {
    return String(user.role_details.name).trim();
  }
  if (user.role_id === 1 || user.roleId === 1) {
    return "Admin";
  }
  return "User";
}

/**
 * Formats ISO date string to readable localized date.
 */
function formatDate(dateStr?: string): string {
  if (!dateStr) return "—";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export const UserTable: React.FC<UserTableProps> = ({ users, isLoading = false }) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs p-12">
        <div className="flex flex-col items-center justify-center space-y-3 text-gray-500">
          <svg
            className="w-8 h-8 animate-spin text-purple-600"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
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
          <span className="text-sm font-medium">Loading users...</span>
        </div>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs p-12 text-center">
        <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center mx-auto mb-3">
          <svg
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        </div>
        <h4 className="text-base font-semibold text-gray-900">No users found</h4>
        <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
          No user accounts match the current filter criteria or none have been registered yet.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider"
              >
                User
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider"
              >
                Email
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider"
              >
                Organization
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider"
              >
                Role
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider"
              >
                Created
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {users.map((user) => {
              const fullName = user.full_name || user.fullName || "Unnamed User";
              const initials = getInitials(fullName, user.email);
              const roleName = resolveRoleName(user);
              const isAdmin = roleName.toLowerCase() === "admin";
              const orgName =
                user.organization?.name ||
                user.organization_name ||
                user.organizationName ||
                (user.organization_id ? `Org #${user.organization_id}` : null);
              const orgCode = user.organization?.code;
              const dateStr = user.created_at || user.createdAt;

              return (
                <tr
                  key={user.id}
                  className="hover:bg-gray-50/75 transition-colors"
                >
                  {/* User Column (Avatar + Full Name) */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0 select-none shadow-2xs"
                        aria-hidden="true"
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900 truncate">
                          {fullName}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Email Column */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-gray-600 font-mono text-xs">
                      {user.email}
                    </span>
                  </td>

                  {/* Organization Column */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    {isAdmin ? (
                      <div className="flex items-center space-x-1.5">
                        <span className="text-purple-900 font-semibold bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200 text-xs shadow-2xs">
                          All Organizations (Global)
                        </span>
                      </div>
                    ) : (user.organization_ids && user.organization_ids.length > 1) ? (
                      <div
                        className="flex items-center space-x-1.5"
                        title={user.organization_names?.join(", ") || undefined}
                      >
                        <span className="text-gray-900 font-medium">
                          {orgName}
                        </span>
                        <span className="text-xs bg-gray-100 text-gray-600 font-medium px-2 py-0.5 rounded-full border border-gray-200">
                          +{user.organization_ids.length - 1} more
                        </span>
                      </div>
                    ) : orgName ? (
                      <div className="flex items-center space-x-1.5">
                        <span className="text-gray-900 font-medium">
                          {orgName}
                        </span>
                        {orgCode && (
                          <span className="text-xs font-mono text-gray-400">
                            ({orgCode})
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400 italic text-xs">None</span>
                    )}
                  </td>

                  {/* Role Column */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={isAdmin ? "purple" : "neutral"} dot={false}>
                      {roleName}
                    </Badge>
                  </td>

                  {/* Status Column */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge
                      status={user.status || "Active"}
                      showDot={true}
                    />
                  </td>

                  {/* Created Date Column */}
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500 text-xs">
                    {formatDate(dateStr)}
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

export default UserTable;
