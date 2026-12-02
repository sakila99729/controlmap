"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { apiClient, UserListItemDto } from "@/lib/api-client";
import { UserTable } from "./UserTable";
import { AddUserModal } from "./AddUserModal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { UserPlus, Search, RefreshCw, Filter } from "lucide-react";

export const UsersView: React.FC = () => {
  const [users, setUsers] = useState<UserListItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Fetch users from API
  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await apiClient.getUsers();
      if (response && response.success && Array.isArray(response.data)) {
        setUsers(response.data);
      } else if (Array.isArray(response)) {
        // Handle direct array response fallback
        setUsers(response);
      } else {
        setUsers(response?.data || []);
      }
    } catch (err: any) {
      setLoadError(err.message || "Failed to load registered users");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle successful creation
  const handleUserCreated = () => {
    setSuccessMessage("User created successfully!");
    fetchUsers();
    // Auto-dismiss success alert after 5 seconds
    setTimeout(() => {
      setSuccessMessage(null);
    }, 5000);
  };

  // Filter users based on search and role
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      // Role filter
      if (roleFilter !== "all") {
        const resolvedRole = (
          user.role_name ||
          user.roleName ||
          user.role ||
          (user.role_id === 1 ? "admin" : "user")
        )
          .toString()
          .toLowerCase();

        if (resolvedRole !== roleFilter.toLowerCase()) {
          return false;
        }
      }

      // Search query filter (matches name, email, or organization)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const fullName = (user.full_name || user.fullName || "").toLowerCase();
        const email = (user.email || "").toLowerCase();
        const orgName = (
          user.organization?.name ||
          user.organization_name ||
          user.organizationName ||
          ""
        ).toLowerCase();

        return fullName.includes(q) || email.includes(q) || orgName.includes(q);
      }

      return true;
    });
  }, [users, roleFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Alert Notifications */}
      {successMessage && (
        <Alert
          variant="success"
          onDismiss={() => setSuccessMessage(null)}
          title="Success"
        >
          {successMessage}
        </Alert>
      )}

      {loadError && (
        <Alert
          variant="error"
          onDismiss={() => setLoadError(null)}
          title="Error Loading Users"
        >
          <div className="flex items-center justify-between">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={fetchUsers}
              className="text-xs font-semibold underline hover:no-underline ml-4"
            >
              Retry
            </button>
          </div>
        </Alert>
      )}

      {/* Action Bar / Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        {/* Left: Search & Filter */}
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <Search className="w-4 h-4" aria-hidden="true" />
            </div>
            <input
              type="text"
              placeholder="Search by name, email, or org..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-blue-50 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <span className="text-sm font-bold">×</span>
              </button>
            )}
          </div>

          {/* Role Filter Dropdown */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="pl-8 pr-8 py-2 bg-blue-50 border border-gray-200 rounded-lg text-sm text-gray-700 font-medium appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="user">User</option>
              </select>
              <div className="absolute left-2.5 top-2.5 pointer-events-none text-gray-400">
                <Filter className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>

            {/* Refresh button */}
            <button
              type="button"
              onClick={fetchUsers}
              disabled={isLoading}
              title="Refresh users"
              className="p-2 text-gray-500 hover:text-purple-700 hover:bg-purple-50 rounded-lg border border-gray-200 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Refresh user list"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? "animate-spin text-purple-700" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Right: User Count & Add User Button */}
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <Badge variant="purple" className="py-1 px-3 text-xs">
            {filteredUsers.length} {filteredUsers.length === 1 ? "user" : "users"}
          </Badge>

          <Button
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
          >
            Add User
          </Button>
        </div>
      </div>

      {/* Users Table */}
      <UserTable users={filteredUsers} isLoading={isLoading} />

      {/* Add User Modal */}
      <AddUserModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={handleUserCreated}
      />
    </div>
  );
};

export default UsersView;
