"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select, type SelectOption } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import type {
  Organization,
  OrganizationLevel,
  CreateOrganizationInput,
  UpdateOrganizationInput,
  OrganizationFormData,
  OrganizationFormErrors,
} from "@/types/organization";
import {
  createOrganization,
  updateOrganization,
  ApiError,
} from "@/lib/api-client";
import { getDescendantIds } from "./utils/tree-builder";

export interface OrganizationModalProps {
  /**
   * Controls modal visibility.
   */
  isOpen: boolean;

  /**
   * Invoked when modal is requested to close.
   */
  onClose: () => void;

  /**
   * Operation mode: "create" or "edit". Defaults to "create".
   */
  mode?: "create" | "edit";

  /**
   * Existing organization entity when in "edit" mode.
   */
  organization?: Organization | null;

  /**
   * Pre-fills parent_id when creating a sub-organization.
   */
  defaultParentId?: string | null;

  /**
   * List of all organizations (used for parent organization dropdown & cycle prevention).
   */
  organizations?: Organization[];

  /**
   * List of all organization levels (used for organization level dropdown).
   */
  levels?: OrganizationLevel[];

  /**
   * Callback fired after successful API creation or update.
   */
  onSuccess?: (savedOrg: Organization) => void;

  /**
   * Optional custom submit handler. If omitted, calls createOrganization or updateOrganization directly.
   */
  onSubmit?: (
    data: CreateOrganizationInput | UpdateOrganizationInput
  ) => Promise<Organization | void>;
}

/**
 * OrganizationModal Component
 *
 * Provides a responsive, accessible dialog form for creating or editing organizations.
 * Features:
 * - Controlled inputs for Name, Code, Level, Parent Organization, and Status.
 * - Uppercase alphanumeric normalization for Code.
 * - Strict circular hierarchy loop prevention: excludes self and all descendants from parent selector.
 * - Inline field validation with descriptive error messages.
 * - Direct integration with api-client.ts (`createOrganization` / `updateOrganization`).
 * - Accessible focus trap and keyboard handling inherited from UI Modal.
 */
export const OrganizationModal: React.FC<OrganizationModalProps> = ({
  isOpen,
  onClose,
  mode = "create",
  organization = null,
  defaultParentId = null,
  organizations = [],
  levels = [],
  onSuccess,
  onSubmit,
}) => {
  const isEditMode = mode === "edit" && !!organization;

  // Form state
  const [formData, setFormData] = useState<OrganizationFormData>({
    name: "",
    code: "",
    level_id: "",
    parent_id: null,
    status: "Active",
    url_connection_name: "",
  });

  const [errors, setErrors] = useState<OrganizationFormErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Test Connection State
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; details?: any } | null>(null);

  // Synchronize form state on open or target change
  useEffect(() => {
    if (isOpen) {
      if (isEditMode && organization) {
        setFormData({
          name: organization.name ?? "",
          code: organization.code ?? "",
          level_id: organization.level_id ?? "",
          parent_id: organization.parent_id ? String(organization.parent_id) : "",
          status: organization.status ?? "Active",
          url_connection_name: organization.url_connection_name ?? "",
        });
      } else {
        setFormData({
          name: "",
          code: "",
          level_id: "",
          parent_id: defaultParentId ? String(defaultParentId) : "",
          status: "Active",
          url_connection_name: "",
        });
      }
      setErrors({});
      setGeneralError(null);
      setIsSubmitting(false);
      setTestResult(null);
    }
  }, [isOpen, isEditMode, organization, defaultParentId]);

  /**
   * Calculate set of excluded IDs for parent dropdown when editing.
   * Includes the current organization itself AND all of its recursive descendants
   * to guarantee no circular hierarchy loops can be created.
   */
  const excludedParentIds = useMemo<Set<string>>(() => {
    const excluded = new Set<string>();
    if (isEditMode && organization?.id) {
      const currentId = String(organization.id);
      excluded.add(currentId);

      try {
        const descendants = getDescendantIds(currentId, organizations);
        for (const descId of descendants) {
          excluded.add(String(descId));
        }
      } catch {
        // Safe internal fallback BFS in case tree-builder is unavailable in test runner
        const queue: string[] = [currentId];
        while (queue.length > 0) {
          const curr = queue.shift()!;
          for (const org of organizations) {
            if (
              org.parent_id &&
              String(org.parent_id) === curr &&
              !excluded.has(String(org.id))
            ) {
              excluded.add(String(org.id));
              queue.push(String(org.id));
            }
          }
        }
      }
    }
    return excluded;
  }, [isEditMode, organization?.id, organizations]);

  /**
   * Filter organizations eligible to be parents.
   */
  const eligibleParentOptions = useMemo<SelectOption[]>(() => {
    const list = isEditMode
      ? organizations.filter((org) => !excludedParentIds.has(String(org.id)))
      : organizations;

    const options: SelectOption[] = [
      { value: "", label: "None (Top-level Organization)" },
    ];

    for (const org of list) {
      options.push({
        value: String(org.id),
        label: `${org.name} (${org.code})`,
      });
    }

    return options;
  }, [organizations, isEditMode, excludedParentIds]);

  /**
   * Map organization levels into Select options, sorted by rank_order.
   */
  const levelOptions = useMemo<SelectOption[]>(() => {
    const sortedLevels = [...levels].sort(
      (a, b) => (a.rank_order ?? 0) - (b.rank_order ?? 0)
    );

    return sortedLevels.map((lvl) => ({
      value: lvl.id,
      label: `${lvl.level_name} (Rank ${lvl.rank_order})`,
    }));
  }, [levels]);

  const statusOptions: SelectOption[] = [
    { value: "Active", label: "Active" },
    { value: "Inactive", label: "Inactive" },
  ];

  /**
   * Field change handler. Automatically uppercases code input.
   */
  const handleChange = (
    field: keyof OrganizationFormData,
    value: string | number | null
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: field === "code" && typeof value === "string" ? value.toUpperCase() : value,
    }));

    // Clear field-level error upon modification
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  /**
   * Client-side validation per requirements & DTO constraints.
   */
  const validate = (): boolean => {
    const newErrors: OrganizationFormErrors = {};

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      newErrors.name = "Organization name is required";
    } else if (trimmedName.length > 150) {
      newErrors.name = "Organization name must be 150 characters or less";
    }

    const trimmedCode = formData.code.trim();
    if (!trimmedCode) {
      newErrors.code = "Organization code is required";
    } else if (trimmedCode.length > 50) {
      newErrors.code = "Organization code must be 50 characters or less";
    } else if (!/^[A-Z0-9_-]+$/.test(trimmedCode)) {
      newErrors.code =
        "Organization code must be uppercase alphanumeric (letters, numbers, hyphens, or underscores)";
    }

    const trimmedUrlConn = formData.url_connection_name?.trim() || "";
    if (trimmedUrlConn.length > 255) {
      newErrors.url_connection_name = "URL connection name must be 255 characters or less";
    }

    if (
      formData.level_id === "" ||
      formData.level_id === null ||
      formData.level_id === undefined
    ) {
      newErrors.level_id = "Organization level is required";
    }

    if (isEditMode && organization?.id) {
      const parentIdStr = formData.parent_id ? String(formData.parent_id) : "";
      if (parentIdStr && parentIdStr === String(organization.id)) {
        newErrors.parent_id = "An organization cannot be its own parent";
      } else if (parentIdStr && excludedParentIds.has(parentIdStr)) {
        newErrors.parent_id =
          "Cannot select a descendant organization as parent (prevents circular loops)";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Test the URL Connection via our internal API route.
   */
  const handleTestConnection = async () => {
    if (!formData.url_connection_name) return;
    setIsTestingConnection(true);
    setTestResult(null);

    try {
      const res = await fetch("/api/scalepad-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url_connection_name: formData.url_connection_name }),
      });

      if (!res.ok) {
        throw new Error(`Failed to test connection (${res.status})`);
      }

      const data = await res.json();
      if (data.connected) {
        setTestResult({
          success: true,
          message: `Connected successfully to client: ${data.client_name || "Unknown"}`,
        });
      } else {
        setTestResult({
          success: false,
          message: data.reason || "Not Connected",
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || "An error occurred while testing.",
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  /**
   * Form submission handler.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: CreateOrganizationInput = {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        level_id: Number(formData.level_id),
        parent_id:
          formData.parent_id && String(formData.parent_id).trim() !== ""
            ? String(formData.parent_id).trim()
            : null,
        url_connection_name:
          formData.url_connection_name && formData.url_connection_name.trim() !== ""
            ? formData.url_connection_name.trim()
            : null,
        status: formData.status || "Active",
      };

      let savedOrg: Organization;

      if (onSubmit) {
        const res = await onSubmit(payload);
        savedOrg =
          (res as Organization) ||
          ({
            ...payload,
            id: isEditMode && organization ? organization.id : "new",
          } as Organization);
      } else if (isEditMode && organization?.id) {
        savedOrg = await updateOrganization(String(organization.id), payload);
      } else {
        savedOrg = await createOrganization(payload);
      }

      if (onSuccess) {
        onSuccess(savedOrg);
      }
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "An unexpected error occurred while saving the organization.";
      setGeneralError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalTitle = isEditMode ? "Edit Organization" : "Create Organization";
  const modalDescription = isEditMode
    ? `Update hierarchy and details for ${organization?.name || "the organization"}.`
    : "Add a new organization unit into the organizational hierarchy.";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      description={modalDescription}
      size="lg"
      closeOnBackdropClick={!isSubmitting}
      showCloseButton={!isSubmitting}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="organization-form"
            variant="primary"
            isLoading={isSubmitting}
          >
            {isEditMode ? "Save Changes" : "Create Organization"}
          </Button>
        </>
      }
    >
      <form
        id="organization-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        {generalError && (
          <Alert variant="error" title="Submission Failed">
            {generalError}
          </Alert>
        )}

        {/* Organization Name */}
        <Input
          id="org-name"
          name="name"
          label="Organization Name"
          required
          placeholder="e.g. Acme Corporation"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          error={errors.name}
          disabled={isSubmitting}
          maxLength={150}
          autoFocus
        />

        {/* Organization Code */}
        <Input
          id="org-code"
          name="code"
          label="Organization Code"
          required
          placeholder="e.g. ACME-HQ"
          value={formData.code}
          onChange={(e) => handleChange("code", e.target.value)}
          error={errors.code}
          helperText="Unique uppercase identifier (max 50 alphanumeric characters or hyphens)."
          disabled={isSubmitting}
          maxLength={50}
        />

        {/* Organization Level */}
        <Select
          id="org-level"
          name="level_id"
          label="Organization Level"
          required
          placeholder="Select an organization level..."
          options={levelOptions}
          value={formData.level_id}
          onChange={(e) =>
            handleChange(
              "level_id",
              e.target.value === "" ? "" : Number(e.target.value)
            )
          }
          error={errors.level_id}
          disabled={isSubmitting || levels.length === 0}
          helperText={
            levels.length === 0
              ? "No organization levels defined yet. Create levels first."
              : undefined
          }
        />

        {/* Parent Organization (with circular loop exclusion) */}
        <Select
          id="org-parent"
          name="parent_id"
          label="Parent Organization"
          options={eligibleParentOptions}
          value={formData.parent_id ?? ""}
          onChange={(e) =>
            handleChange(
              "parent_id",
              e.target.value === "" ? null : e.target.value
            )
          }
          error={errors.parent_id}
          disabled={isSubmitting}
          helperText={
            isEditMode
              ? "Organizations cannot select themselves or any of their descendants as a parent."
              : "Select a parent organization to place this within the hierarchy, or leave as None for top-level."
          }
        />

        {/* URL Connection Name */}
        <div className="flex flex-col space-y-1">
          <label htmlFor="org-url-connection-name" className="block text-sm font-medium text-gray-700">
            URL Connection Name
          </label>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <Input
                id="org-url-connection-name"
                name="url_connection_name"
                placeholder="e.g. acme-corp or https://acme.controlmap.com"
                value={formData.url_connection_name || ""}
                onChange={(e) => handleChange("url_connection_name", e.target.value)}
                error={errors.url_connection_name}
                helperText="Optional URL connection identifier or endpoint name."
                disabled={isSubmitting}
                maxLength={255}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleTestConnection}
              disabled={!formData.url_connection_name || isTestingConnection || isSubmitting}
              isLoading={isTestingConnection}
            >
              Test Connection
            </Button>
          </div>
          {testResult && (
             <div className="mt-2">
               <Alert variant={testResult.success ? "success" : "error"} title={testResult.success ? "Success" : "Failed"}>
                 {testResult.message}
               </Alert>
             </div>
          )}
        </div>

        {/* Status */}
        <Select
          id="org-status"
          name="status"
          label="Status"
          required
          options={statusOptions}
          value={formData.status}
          onChange={(e) => handleChange("status", e.target.value)}
          error={errors.status}
          disabled={isSubmitting}
        />
      </form>
    </Modal>
  );
};

export default OrganizationModal;
