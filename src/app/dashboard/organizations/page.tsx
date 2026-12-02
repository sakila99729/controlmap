"use client";

import React from "react";
import OrganizationsView from "@/components/organizations/OrganizationsView";

/**
 * Dashboard Organizations & Hierarchy Management Page.
 * Renders page header and delegates tabbed tree/level management
 * and CRUD modal orchestration to OrganizationsView.
 */
export default function OrganizationsPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
          Organizations &amp; Hierarchy
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Manage and view your organization structure, hierarchy, and level classifications.
        </p>
      </div>

      {/* Main Tabbed Management View */}
      <OrganizationsView />
    </div>
  );
}
