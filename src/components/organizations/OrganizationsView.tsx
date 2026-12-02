"use client";

import React, { useState, useEffect, useCallback } from "react";
import { FolderTree, Layers, Plus } from "lucide-react";
import type {
  Organization,
  OrganizationLevel,
  OrganizationModalState,
  OrganizationLevelModalState,
  DeleteConfirmDialogState,
  OrganizationTabType,
  CreateOrganizationInput,
  UpdateOrganizationInput,
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
} from "@/types/organization";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useOrganizationLevels } from "@/hooks/useOrganizationLevels";
import { Alert, ConfirmDialog, Badge, Button } from "@/components/ui";

// Feature subcomponents
import OrganizationTree from "./OrganizationTree";
import LevelManagementView from "./LevelManagementView";
import OrganizationModal from "./OrganizationModal";
import OrganizationLevelModal from "./OrganizationLevelModal";

export interface AlertNotification {
  type: "success" | "error" | "warning" | "info";
  title?: string;
  message: string;
}

export interface OrganizationsViewProps {
  /**
   * Optional initial active tab ('hierarchy' or 'levels'). Defaults to 'hierarchy'.
   */
  initialTab?: OrganizationTabType;
  /**
   * Controlled open state for Add Organization modal from external page header button.
   */
  isAddOrgOpen?: boolean;
  /**
   * Callback invoked when Add Organization modal closes.
   */
  onCloseAddOrg?: () => void;
  /**
   * Callback invoked when Add Organization action is triggered internally.
   */
  onOpenAddOrg?: () => void;
  /**
   * Whether to render an internal header banner if mounted standalone. Default false.
   */
  showHeader?: boolean;
}

/**
 * Top-level container component for Organization & Level Management.
 * Renders tab navigation, hosts CRUD modals and confirmation dialogs,
 * and manages global alert banners for user feedback.
 */
export const OrganizationsView: React.FC<OrganizationsViewProps> = ({
  initialTab = "hierarchy",
  isAddOrgOpen = false,
  onCloseAddOrg,
  onOpenAddOrg,
  showHeader = false,
}) => {
  // Active Tab state
  const [activeTab, setActiveTab] = useState<OrganizationTabType>(initialTab);

  // Data fetching hooks
  const {
    organizations,
    isLoading: isOrgsLoading,
    error: orgsError,
    fetchOrganizations,
    addOrganization,
    editOrganization,
    removeOrganization,
    clearError: clearOrgsError,
  } = useOrganizations();

  const {
    levels,
    isLoading: isLevelsLoading,
    error: levelsError,
    fetchLevels,
    addLevel,
    editLevel,
    removeLevel,
    clearError: clearLevelsError,
  } = useOrganizationLevels();

  // Notification Banner State
  const [alert, setAlert] = useState<AlertNotification | null>(null);

  // Auto-dismiss alert after 5 seconds
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => {
      setAlert(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [alert]);

  // Sync hook errors into alert banner if not already showing an alert
  useEffect(() => {
    if (orgsError) {
      setAlert({
        type: "error",
        title: "Organization Error",
        message: orgsError,
      });
    }
  }, [orgsError]);

  useEffect(() => {
    if (levelsError) {
      setAlert({
        type: "error",
        title: "Organization Level Error",
        message: levelsError,
      });
    }
  }, [levelsError]);

  // Modal States
  const [orgModalState, setOrgModalState] = useState<OrganizationModalState>({
    isOpen: false,
    mode: "create",
    organization: null,
    defaultParentId: null,
  });

  const [levelModalState, setLevelModalState] = useState<OrganizationLevelModalState>({
    isOpen: false,
    mode: "create",
    level: null,
  });

  const [deleteDialogState, setDeleteDialogState] = useState<DeleteConfirmDialogState>({
    isOpen: false,
    itemType: "organization",
    item: null,
    hasChildren: false,
    childCount: 0,
  });

  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Synchronize external isAddOrgOpen prop (e.g. from page header "+ Add Organization" button)
  useEffect(() => {
    if (isAddOrgOpen) {
      setOrgModalState({
        isOpen: true,
        mode: "create",
        organization: null,
        defaultParentId: null,
      });
    }
  }, [isAddOrgOpen]);

  // --------------------------------------------------------------------------
  // Organization Handlers
  // --------------------------------------------------------------------------

  const handleOpenCreateOrg = useCallback(
    (parentId: string | null = null) => {
      if (onOpenAddOrg) {
        onOpenAddOrg();
      }
      setOrgModalState({
        isOpen: true,
        mode: "create",
        organization: null,
        defaultParentId: parentId,
      });
    },
    [onOpenAddOrg]
  );

  const handleOpenEditOrg = useCallback((org: Organization) => {
    setOrgModalState({
      isOpen: true,
      mode: "edit",
      organization: org,
      defaultParentId: null,
    });
  }, []);

  const handleCloseOrgModal = useCallback(() => {
    setOrgModalState((prev) => ({ ...prev, isOpen: false }));
    onCloseAddOrg?.();
  }, [onCloseAddOrg]);

  const handleSaveOrganization = useCallback(
    async (formData: CreateOrganizationInput | UpdateOrganizationInput) => {
      try {
        if (orgModalState.mode === "create") {
          const created = await addOrganization(formData as CreateOrganizationInput);
          setAlert({
            type: "success",
            title: "Organization Created",
            message: `Organization "${created.name}" was successfully created.`,
          });
        } else if (orgModalState.organization) {
          const updated = await editOrganization(
            orgModalState.organization.id,
            formData as UpdateOrganizationInput
          );
          setAlert({
            type: "success",
            title: "Organization Updated",
            message: `Organization "${updated.name}" was successfully updated.`,
          });
        }
        handleCloseOrgModal();
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to save organization";
        setAlert({
          type: "error",
          title: "Save Failed",
          message,
        });
        throw err;
      }
    },
    [orgModalState, addOrganization, editOrganization, handleCloseOrgModal]
  );

  const handleOpenDeleteOrg = useCallback(
    (org: Organization) => {
      const childOrgs = organizations.filter((o) => o.parent_id === org.id);
      const hasChildren = childOrgs.length > 0;

      setDeleteDialogState({
        isOpen: true,
        itemType: "organization",
        item: org,
        hasChildren,
        childCount: childOrgs.length,
      });
    },
    [organizations]
  );

  // --------------------------------------------------------------------------
  // Organization Level Handlers
  // --------------------------------------------------------------------------

  const handleOpenCreateLevel = useCallback(() => {
    setLevelModalState({
      isOpen: true,
      mode: "create",
      level: null,
    });
  }, []);

  const handleOpenEditLevel = useCallback((level: OrganizationLevel) => {
    setLevelModalState({
      isOpen: true,
      mode: "edit",
      level,
    });
  }, []);

  const handleCloseLevelModal = useCallback(() => {
    setLevelModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleSaveLevel = useCallback(
    async (formData: CreateOrganizationLevelInput | UpdateOrganizationLevelInput) => {
      try {
        if (levelModalState.mode === "create") {
          const created = await addLevel(formData as CreateOrganizationLevelInput);
          setAlert({
            type: "success",
            title: "Level Created",
            message: `Level "${created.level_name}" was successfully created.`,
          });
        } else if (levelModalState.level) {
          const updated = await editLevel(
            levelModalState.level.id,
            formData as UpdateOrganizationLevelInput
          );
          setAlert({
            type: "success",
            title: "Level Updated",
            message: `Level "${updated.level_name}" was successfully updated.`,
          });
        }
        handleCloseLevelModal();
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to save organization level";
        setAlert({
          type: "error",
          title: "Save Failed",
          message,
        });
        throw err;
      }
    },
    [levelModalState, addLevel, editLevel, handleCloseLevelModal]
  );

  const handleOpenDeleteLevel = useCallback(
    (level: OrganizationLevel) => {
      const assignedOrgs = organizations.filter((o) => o.level_id === level.id);
      const hasChildren = assignedOrgs.length > 0;

      setDeleteDialogState({
        isOpen: true,
        itemType: "level",
        item: level,
        hasChildren,
        childCount: assignedOrgs.length,
      });
    },
    [organizations]
  );

  // --------------------------------------------------------------------------
  // Delete Confirmation Handler
  // --------------------------------------------------------------------------

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteDialogState.item) return;

    setIsDeleting(true);
    try {
      if (deleteDialogState.itemType === "organization") {
        const org = deleteDialogState.item as Organization;
        await removeOrganization(org.id);
        setAlert({
          type: "success",
          title: "Organization Deleted",
          message: `Organization "${org.name}" has been permanently removed.`,
        });
      } else {
        const level = deleteDialogState.item as OrganizationLevel;
        await removeLevel(level.id);
        setAlert({
          type: "success",
          title: "Level Deleted",
          message: `Level "${level.level_name}" has been permanently removed.`,
        });
      }
      setDeleteDialogState((prev) => ({ ...prev, isOpen: false, item: null }));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete item";
      setAlert({
        type: "error",
        title: "Delete Failed",
        message,
      });
    } finally {
      setIsDeleting(false);
    }
  }, [deleteDialogState, removeOrganization, removeLevel]);

  // Helper for delete dialog message
  const renderDeleteMessage = () => {
    if (!deleteDialogState.item) return null;

    if (deleteDialogState.itemType === "organization") {
      const org = deleteDialogState.item as Organization;
      if (deleteDialogState.hasChildren) {
        return (
          <div className="space-y-2">
            <p>
              Are you sure you want to delete{" "}
              <strong className="text-gray-900 font-semibold">{org.name}</strong>?
            </p>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs leading-relaxed">
              ⚠️ <strong>Warning:</strong> This organization has{" "}
              <strong>{deleteDialogState.childCount} sub-organization(s)</strong>.
              Deleting it may leave children orphaned or fail due to database hierarchy constraints.
            </div>
          </div>
        );
      }
      return (
        <p>
          Are you sure you want to delete organization{" "}
          <strong className="text-gray-900 font-semibold">{org.name}</strong>? This action
          cannot be undone.
        </p>
      );
    }

    const level = deleteDialogState.item as OrganizationLevel;
    if (deleteDialogState.hasChildren) {
      return (
        <div className="space-y-2">
          <p>
            Are you sure you want to delete level{" "}
            <strong className="text-gray-900 font-semibold">{level.level_name}</strong>?
          </p>
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs leading-relaxed">
            ⚠️ <strong>Warning:</strong>{" "}
            <strong>{deleteDialogState.childCount} organization(s)</strong> are currently
            assigned to this level. Deleting it may cause foreign key constraint violations.
          </div>
        </div>
      );
    }
    return (
      <p>
        Are you sure you want to delete organization level{" "}
        <strong className="text-gray-900 font-semibold">{level.level_name}</strong>? This
        action cannot be undone.
      </p>
    );
  };

  return (
    <div className="space-y-6">
      {/* Optional Standalone Header */}
      {showHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
              Organizations &amp; Hierarchy
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Manage and view your organization structure, hierarchy, and level classifications.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {activeTab === "hierarchy" ? (
              <Button
                onClick={() => handleOpenCreateOrg(null)}
                leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
              >
                Add Organization
              </Button>
            ) : (
              <Button
                onClick={handleOpenCreateLevel}
                leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
              >
                Add Level
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Global Alert Notification Banner */}
      {alert && (
        <Alert
          variant={alert.type}
          title={alert.title}
          onDismiss={() => {
            setAlert(null);
            clearOrgsError();
            clearLevelsError();
          }}
          className="shadow-sm"
        >
          {alert.message}
        </Alert>
      )}

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav
          className="flex space-x-8 -mb-px"
          role="tablist"
          aria-label="Organization Management Tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "hierarchy"}
            aria-controls="tab-panel-hierarchy"
            id="tab-hierarchy"
            onClick={() => setActiveTab("hierarchy")}
            className={`py-3.5 px-1 inline-flex items-center gap-2 border-b-2 text-sm font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
              activeTab === "hierarchy"
                ? "border-purple-600 text-purple-700 font-semibold"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <FolderTree className="w-4 h-4" aria-hidden="true" />
            <span>Organization Hierarchy</span>
            <Badge
              variant={activeTab === "hierarchy" ? "purple" : "neutral"}
              className="ml-1"
            >
              {organizations.length}
            </Badge>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "levels"}
            aria-controls="tab-panel-levels"
            id="tab-levels"
            onClick={() => setActiveTab("levels")}
            className={`py-3.5 px-1 inline-flex items-center gap-2 border-b-2 text-sm font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
              activeTab === "levels"
                ? "border-purple-600 text-purple-700 font-semibold"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
            <span>Organization Levels</span>
            <Badge
              variant={activeTab === "levels" ? "purple" : "neutral"}
              className="ml-1"
            >
              {levels.length}
            </Badge>
          </button>
        </nav>
      </div>

      {/* Tab Panels */}
      <div className="mt-4">
        {activeTab === "hierarchy" && (
          <div
            role="tabpanel"
            id="tab-panel-hierarchy"
            aria-labelledby="tab-hierarchy"
            className="focus:outline-none"
          >
            <OrganizationTree
              organizations={organizations}
              levels={levels}
              isLoading={isOrgsLoading || isLevelsLoading}
              onAddOrganization={(defaultParentId) => handleOpenCreateOrg(defaultParentId ?? null)}
              onAddSubOrganization={(parentOrg) => handleOpenCreateOrg(parentOrg.id)}
              onEditOrganization={handleOpenEditOrg}
              onDeleteOrganization={handleOpenDeleteOrg}
              onRefresh={fetchOrganizations}
            />
          </div>
        )}

        {activeTab === "levels" && (
          <div
            role="tabpanel"
            id="tab-panel-levels"
            aria-labelledby="tab-levels"
            className="focus:outline-none"
          >
            <LevelManagementView
              levels={levels}
              organizations={organizations}
              isLoading={isLevelsLoading}
              onAddLevel={handleOpenCreateLevel}
              onEditLevel={handleOpenEditLevel}
              onDeleteLevel={handleOpenDeleteLevel}
              onRefresh={fetchLevels}
            />
          </div>
        )}
      </div>

      {/* Organization Create / Edit Modal */}
      <OrganizationModal
        isOpen={orgModalState.isOpen}
        mode={orgModalState.mode}
        organization={orgModalState.organization}
        defaultParentId={orgModalState.defaultParentId}
        organizations={organizations}
        levels={levels}
        onClose={handleCloseOrgModal}
        onSubmit={handleSaveOrganization}
        onSuccess={() => {
          fetchOrganizations();
          handleCloseOrgModal();
        }}
      />

      {/* Organization Level Create / Edit Modal */}
      <OrganizationLevelModal
        isOpen={levelModalState.isOpen}
        mode={levelModalState.mode}
        level={levelModalState.level}
        onClose={handleCloseLevelModal}
        onSubmit={handleSaveLevel}
        onSuccess={() => {
          fetchLevels();
          handleCloseLevelModal();
        }}
      />

      {/* Universal Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialogState.isOpen}
        onClose={() =>
          !isDeleting &&
          setDeleteDialogState((prev) => ({ ...prev, isOpen: false, item: null }))
        }
        onConfirm={handleConfirmDelete}
        title={
          deleteDialogState.itemType === "organization"
            ? "Delete Organization"
            : "Delete Organization Level"
        }
        message={renderDeleteMessage()}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default OrganizationsView;
