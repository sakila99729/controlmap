"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, Pencil, Trash2, Layers, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Alert } from "@/components/ui/Alert";
import { LevelBadge } from "@/components/ui/Badge";
import { OrganizationLevelModal } from "./OrganizationLevelModal";
import type { Organization, OrganizationLevel } from "@/types/organization";
import {
  getOrganizationLevels,
  deleteOrganizationLevel,
  ApiError,
} from "@/lib/api-client";

export interface LevelManagementViewProps {
  /**
   * Optional externally managed levels list (e.g. from useOrganizationLevels hook).
   * If omitted, fetches internally on component mount.
   */
  levels?: OrganizationLevel[];

  /**
   * Optional organizations list (for dependency checking / warnings).
   */
  organizations?: Organization[];

  /**
   * External loading indicator.
   */
  isLoading?: boolean;

  /**
   * External error message.
   */
  error?: string | null;

  /**
   * Callback to open create level modal externally.
   */
  onAddLevel?: () => void;

  /**
   * Callback to open edit level modal externally.
   */
  onEditLevel?: (level: OrganizationLevel) => void;

  /**
   * Callback to open delete level dialog externally.
   */
  onDeleteLevel?: (level: OrganizationLevel) => void;

  /**
   * Callback to refresh levels when externally managed.
   */
  onRefresh?: () => Promise<any> | void;

  /**
   * Callback notifying parent of level modifications.
   */
  onLevelsChange?: (levels: OrganizationLevel[]) => void;
}

/**
 * LevelManagementView Component
 *
 * Dedicated management view and tabular interface for Organization Levels.
 * Features:
 * - Lists organizational tiers sorted deterministically by rank_order ascending.
 * - Displays Rank Badge, Level Name, and Description.
 * - "Add Level" action triggering OrganizationLevelModal in create mode.
 * - Per-row "Edit" action triggering OrganizationLevelModal in edit mode.
 * - Per-row "Delete" action prompting a ConfirmDialog with warning.
 * - Seamless integration with api-client.ts (`getOrganizationLevels` / `deleteOrganizationLevel`).
 * - Supports both controlled (props from hook) and autonomous (self-fetching) modes.
 */
export const LevelManagementView: React.FC<LevelManagementViewProps> = ({
  levels: externalLevels,
  organizations,
  isLoading: externalIsLoading,
  error: externalError,
  onAddLevel,
  onEditLevel,
  onDeleteLevel,
  onRefresh,
  onLevelsChange,
}) => {
  // Autonomous state (used if external props are not provided)
  const [internalLevels, setInternalLevels] = useState<OrganizationLevel[]>([]);
  const [internalLoading, setInternalLoading] = useState<boolean>(
    externalLevels === undefined
  );
  const [internalError, setInternalError] = useState<string | null>(null);

  // Modal & Dialog state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedLevel, setSelectedLevel] = useState<OrganizationLevel | null>(
    null
  );

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [levelToDelete, setLevelToDelete] = useState<OrganizationLevel | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Feedback notifications
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const isControlled = externalLevels !== undefined;
  const effectiveLevels = isControlled ? externalLevels : internalLevels;
  const effectiveLoading = isControlled
    ? !!externalIsLoading
    : internalLoading;
  const effectiveError = isControlled ? externalError : internalError;

  /**
   * Internal fetcher when operating autonomously.
   */
  const loadLevels = useCallback(async () => {
    if (isControlled) {
      if (onRefresh) {
        await onRefresh();
      }
      return;
    }

    setInternalLoading(true);
    setInternalError(null);
    try {
      const data = await getOrganizationLevels();
      const list = Array.isArray(data) ? data : [];
      setInternalLevels(list);
      if (onLevelsChange) {
        onLevelsChange(list);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to load organization levels";
      setInternalError(msg);
    } finally {
      setInternalLoading(false);
    }
  }, [isControlled, onRefresh, onLevelsChange]);

  useEffect(() => {
    if (!isControlled) {
      loadLevels();
    }
  }, [isControlled, loadLevels]);

  /**
   * Sort levels by rank_order ascending (Rank 1 is top tier).
   */
  const sortedLevels = useMemo(() => {
    return [...effectiveLevels].sort(
      (a, b) => (a.rank_order ?? 0) - (b.rank_order ?? 0)
    );
  }, [effectiveLevels]);

  /**
   * Open modal in create mode.
   */
  const handleOpenCreate = () => {
    if (onAddLevel) {
      onAddLevel();
      return;
    }
    setModalMode("create");
    setSelectedLevel(null);
    setIsModalOpen(true);
  };

  /**
   * Open modal in edit mode.
   */
  const handleOpenEdit = (level: OrganizationLevel) => {
    if (onEditLevel) {
      onEditLevel(level);
      return;
    }
    setModalMode("edit");
    setSelectedLevel(level);
    setIsModalOpen(true);
  };

  /**
   * Open delete confirmation dialog.
   */
  const handleOpenDelete = (level: OrganizationLevel) => {
    if (onDeleteLevel) {
      onDeleteLevel(level);
      return;
    }
    setLevelToDelete(level);
    setIsDeleteDialogOpen(true);
  };

  /**
   * Confirm and execute deletion via api-client.
   */
  const handleConfirmDelete = async () => {
    if (!levelToDelete) return;

    setIsDeleting(true);
    setFeedback(null);

    try {
      await deleteOrganizationLevel(levelToDelete.id);
      setFeedback({
        type: "success",
        message: `Organization level "${levelToDelete.level_name}" was successfully deleted.`,
      });
      setIsDeleteDialogOpen(false);
      setLevelToDelete(null);

      // Refresh list
      if (onRefresh) {
        await onRefresh();
      } else {
        await loadLevels();
      }
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to delete organization level. It may be referenced by active organizations.";
      setFeedback({
        type: "error",
        message,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * Success handler for OrganizationLevelModal.
   */
  const handleModalSuccess = async (savedLevel: OrganizationLevel) => {
    setFeedback({
      type: "success",
      message:
        modalMode === "edit"
          ? `Level "${savedLevel.level_name}" was successfully updated.`
          : `Level "${savedLevel.level_name}" was successfully created.`,
    });

    if (onRefresh) {
      await onRefresh();
    } else {
      await loadLevels();
    }
  };

  const assignedOrgsCount = useMemo(() => {
    if (!levelToDelete || !organizations) return 0;
    return organizations.filter((o) => o.level_id === levelToDelete.id).length;
  }, [levelToDelete, organizations]);

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Organization Levels
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Configure hierarchy tiers and rank orders (Rank 1 represents the top-most tier).
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={handleOpenCreate}
          leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
        >
          Add Level
        </Button>
      </div>

      {/* Notifications banner */}
      {feedback && (
        <Alert
          variant={feedback.type}
          onDismiss={() => setFeedback(null)}
          title={feedback.type === "success" ? "Success" : "Error"}
        >
          {feedback.message}
        </Alert>
      )}

      {/* Error state */}
      {effectiveError && (
        <Alert variant="error" title="Error Loading Levels">
          {effectiveError}
        </Alert>
      )}

      {/* Levels Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {effectiveLoading ? (
          <div className="p-12 flex flex-col items-center justify-center text-gray-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-purple-600" aria-hidden="true" />
            <span className="text-sm font-medium">Loading organization levels...</span>
          </div>
        ) : sortedLevels.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
              <Layers className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-gray-900">
              No organization levels configured
            </h3>
            <p className="text-sm text-gray-500 max-w-sm mt-1 mb-4">
              Organization levels define the hierarchical tiers (e.g. Enterprise, Subsidiary, Division).
            </p>
            <Button
              type="button"
              variant="primary"
              onClick={handleOpenCreate}
              leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            >
              Add First Level
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-600">
              <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b border-gray-200">
                <tr>
                  <th scope="col" className="px-6 py-3.5 font-semibold w-32">
                    Rank Order
                  </th>
                  <th scope="col" className="px-6 py-3.5 font-semibold w-56">
                    Level Name
                  </th>
                  <th scope="col" className="px-6 py-3.5 font-semibold">
                    Description
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3.5 font-semibold text-right w-36"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sortedLevels.map((lvl) => (
                  <tr
                    key={lvl.id}
                    className="hover:bg-gray-50/70 transition-colors"
                  >
                    {/* Rank Order Badge */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <LevelBadge rank={lvl.rank_order} />
                    </td>

                    {/* Level Name */}
                    <td className="px-6 py-4 font-semibold text-gray-900 whitespace-nowrap">
                      {lvl.level_name}
                    </td>

                    {/* Description */}
                    <td className="px-6 py-4 text-gray-600">
                      {lvl.description ? (
                        <span>{lvl.description}</span>
                      ) : (
                        <span className="text-gray-400 italic">
                          No description provided
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(lvl)}
                          className="text-purple-600 hover:text-purple-800 hover:bg-purple-50 px-2 py-1"
                          aria-label={`Edit ${lvl.level_name}`}
                          title="Edit level"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                          <span className="sr-only sm:not-sr-only sm:ml-1 text-xs">
                            Edit
                          </span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDelete(lvl)}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1"
                          aria-label={`Delete ${lvl.level_name}`}
                          title="Delete level"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span className="sr-only sm:not-sr-only sm:ml-1 text-xs">
                            Delete
                          </span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Organization Level Modal (only rendered if not controlled externally via onAddLevel) */}
      {!onAddLevel && (
        <OrganizationLevelModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedLevel(null);
          }}
          mode={modalMode}
          level={selectedLevel}
          onSuccess={handleModalSuccess}
        />
      )}

      {/* Delete Confirmation Dialog (only rendered if not controlled externally via onDeleteLevel) */}
      {!onDeleteLevel && (
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          onClose={() => {
            if (!isDeleting) {
              setIsDeleteDialogOpen(false);
              setLevelToDelete(null);
            }
          }}
          onConfirm={handleConfirmDelete}
          title="Delete Organization Level"
          variant="danger"
          confirmText="Delete Level"
          cancelText="Cancel"
          isLoading={isDeleting}
          message={
            <div>
              <p>
                Are you sure you want to delete the organization level{" "}
                <strong className="text-gray-900 font-semibold">
                  "{levelToDelete?.level_name}"
                </strong>{" "}
                (Rank {levelToDelete?.rank_order})?
              </p>
              {assignedOrgsCount > 0 ? (
                <p className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200">
                  Warning: {assignedOrgsCount} active organization(s) are currently assigned to this level.
                  The database foreign key constraint will prevent deletion.
                </p>
              ) : (
                <p className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200">
                  Warning: If active organizations are currently assigned to this level,
                  the database foreign key constraint will prevent deletion.
                </p>
              )}
            </div>
          }
        />
      )}
    </div>
  );
};

export default LevelManagementView;
