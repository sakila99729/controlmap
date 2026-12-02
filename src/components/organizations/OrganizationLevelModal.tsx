"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import type {
  OrganizationLevel,
  CreateOrganizationLevelInput,
  UpdateOrganizationLevelInput,
  OrganizationLevelFormData,
  OrganizationLevelFormErrors,
} from "@/types/organization";
import {
  createOrganizationLevel,
  updateOrganizationLevel,
  ApiError,
} from "@/lib/api-client";

export interface OrganizationLevelModalProps {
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
   * Existing level entity when in "edit" mode.
   */
  level?: OrganizationLevel | null;

  /**
   * Callback fired after successful API creation or update.
   */
  onSuccess?: (savedLevel: OrganizationLevel) => void;

  /**
   * Optional custom submit handler. If omitted, calls createOrganizationLevel or updateOrganizationLevel directly.
   */
  onSubmit?: (
    data: CreateOrganizationLevelInput | UpdateOrganizationLevelInput
  ) => Promise<OrganizationLevel | void>;
}

/**
 * OrganizationLevelModal Component
 *
 * Provides a responsive, accessible dialog form for creating or editing Organization Levels.
 * Features:
 * - Controlled inputs for Level Name, Rank Order, and Description.
 * - Integer validation for hierarchical Rank Order (1 = top-level tier).
 * - Inline field validation with descriptive error messages.
 * - Direct integration with api-client.ts (`createOrganizationLevel` / `updateOrganizationLevel`).
 * - Accessible dialog semantics and keyboard navigation.
 */
export const OrganizationLevelModal: React.FC<OrganizationLevelModalProps> = ({
  isOpen,
  onClose,
  mode = "create",
  level = null,
  onSuccess,
  onSubmit,
}) => {
  const isEditMode = mode === "edit" && !!level;

  // Form state
  const [formData, setFormData] = useState<OrganizationLevelFormData>({
    level_name: "",
    rank_order: "",
    description: "",
  });

  const [errors, setErrors] = useState<OrganizationLevelFormErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Synchronize form state on open or target change
  useEffect(() => {
    if (isOpen) {
      if (isEditMode && level) {
        setFormData({
          level_name: level.level_name ?? "",
          rank_order: level.rank_order ?? "",
          description: level.description ?? "",
        });
      } else {
        setFormData({
          level_name: "",
          rank_order: "",
          description: "",
        });
      }
      setErrors({});
      setGeneralError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, isEditMode, level]);

  const handleChange = (
    field: keyof OrganizationLevelFormData,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  /**
   * Client-side validation per requirements & DTO constraints.
   */
  const validate = (): boolean => {
    const newErrors: OrganizationLevelFormErrors = {};

    const trimmedName = formData.level_name.trim();
    if (!trimmedName) {
      newErrors.level_name = "Level name is required";
    } else if (trimmedName.length > 50) {
      newErrors.level_name = "Level name must be 50 characters or less";
    }

    if (
      formData.rank_order === "" ||
      formData.rank_order === null ||
      formData.rank_order === undefined
    ) {
      newErrors.rank_order = "Rank order is required";
    } else {
      const parsedRank = Number(formData.rank_order);
      if (Number.isNaN(parsedRank) || !Number.isInteger(parsedRank)) {
        newErrors.rank_order = "Rank order must be a valid integer";
      } else if (parsedRank < 1) {
        newErrors.rank_order = "Rank order must be at least 1";
      }
    }

    if (formData.description && formData.description.length > 255) {
      newErrors.description = "Description must be 255 characters or less";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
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
      const payload: CreateOrganizationLevelInput = {
        level_name: formData.level_name.trim(),
        rank_order: Number(formData.rank_order),
        description: formData.description?.trim() ? formData.description.trim() : null,
      };

      let savedLevel: OrganizationLevel;

      if (onSubmit) {
        const res = await onSubmit(payload);
        savedLevel =
          (res as OrganizationLevel) ||
          ({
            ...payload,
            id: isEditMode && level ? level.id : Date.now(),
          } as OrganizationLevel);
      } else if (isEditMode && level?.id !== undefined) {
        savedLevel = await updateOrganizationLevel(level.id, payload);
      } else {
        savedLevel = await createOrganizationLevel(payload);
      }

      if (onSuccess) {
        onSuccess(savedLevel);
      }
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "An unexpected error occurred while saving the organization level.";
      setGeneralError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalTitle = isEditMode
    ? "Edit Organization Level"
    : "Create Organization Level";
  const modalDescription = isEditMode
    ? `Modify rank order and description for ${level?.level_name || "this level"}.`
    : "Define a new organizational tier and its hierarchical rank order.";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      description={modalDescription}
      size="md"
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
            form="organization-level-form"
            variant="primary"
            isLoading={isSubmitting}
          >
            {isEditMode ? "Save Changes" : "Create Level"}
          </Button>
        </>
      }
    >
      <form
        id="organization-level-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        {generalError && (
          <Alert variant="error" title="Submission Failed">
            {generalError}
          </Alert>
        )}

        {/* Level Name */}
        <Input
          id="level-name"
          name="level_name"
          label="Level Name"
          required
          placeholder="e.g. Enterprise, Subsidiary, Division"
          value={formData.level_name}
          onChange={(e) => handleChange("level_name", e.target.value)}
          error={errors.level_name}
          disabled={isSubmitting}
          maxLength={50}
          autoFocus
        />

        {/* Rank Order */}
        <Input
          id="rank-order"
          name="rank_order"
          label="Rank Order"
          type="number"
          required
          min={1}
          step={1}
          placeholder="e.g. 1"
          value={formData.rank_order}
          onChange={(e) => handleChange("rank_order", e.target.value)}
          error={errors.rank_order}
          helperText="Determines hierarchical hierarchy (1 is the top-most tier)."
          disabled={isSubmitting}
        />

        {/* Description */}
        <div className="w-full">
          <label
            htmlFor="level-description"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Description
          </label>
          <textarea
            id="level-description"
            name="description"
            rows={3}
            value={formData.description}
            onChange={(e) => handleChange("description", e.target.value)}
            disabled={isSubmitting}
            maxLength={255}
            placeholder="Optional details regarding responsibilities or scope of this tier..."
            aria-invalid={!!errors.description}
            className={[
              "w-full px-4 py-2.5 bg-blue-50 border rounded-lg text-sm text-gray-900 resize-none",
              "focus:outline-none focus:ring-2 focus:bg-white transition-colors placeholder:text-gray-400",
              errors.description
                ? "border-red-500 focus:ring-red-500 bg-red-50/20 text-red-900"
                : "border-gray-200 focus:border-transparent focus:ring-purple-500",
              isSubmitting ? "opacity-60 cursor-not-allowed bg-gray-100" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
          {errors.description ? (
            <p className="text-xs text-red-600 mt-1 font-medium">
              {errors.description}
            </p>
          ) : (
            <p className="text-xs text-gray-500 mt-1">
              Max 255 characters.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default OrganizationLevelModal;
