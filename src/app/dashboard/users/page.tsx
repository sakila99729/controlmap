"use client";

import React from "react";
import UsersView from "@/components/users/UsersView";

/**
 * Dashboard Users & Access Management Page.
 * Displays page heading, registered user accounts table,
 * search & role filters, and modal registration orchestration.
 */
export default function UsersPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
          Users &amp; Access Management
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Manage registered users, their assigned organizational branches, and system access roles.
        </p>
      </div>

      {/* Main Users View */}
      <UsersView />
    </div>
  );
}
