"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select, SelectOption } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import OrganizationTreeSelector from "@/components/auth/OrganizationTreeSelector";
import { apiClient, UserRoleDto } from "@/lib/api-client";
import { Eye, EyeOff, UserPlus } from "lucide-react";

export interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const DEFAULT_ROLE_OPTIONS: SelectOption[] = [
  { value: 2, label: "User" },
  { value: 1, label: "Admin" },
];

export const AddUserModal: React.FC<AddUserModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [roleId, setRoleId] = useState<string | number>(2);
  const [organizationId, setOrganizationId] = useState("");
  const [selectedOrgIds, setSelectedOrgIds] = useState<string[]>([]);
  const [allOrgs, setAllOrgs] = useState<any[]>([]);
  const [showPassword, setShowPassword] = useState(false);

  const [roleOptions, setRoleOptions] = useState<SelectOption[]>(DEFAULT_ROLE_OPTIONS);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Reset form fields
  const resetForm = useCallback(() => {
    setFullName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setRoleId(2);
    setOrganizationId("");
    setSelectedOrgIds([]);
    setShowPassword(false);
    setSubmitError(null);
    setValidationErrors({});
  }, []);

  // Fetch available organizations to support auto-selecting all for Admin
  useEffect(() => {
    async function loadOrgs() {
      try {
        const orgs = await apiClient.getOrganizations();
        if (Array.isArray(orgs)) {
          setAllOrgs(orgs);
        }
      } catch {
        // Fallback
      }
    }
    loadOrgs();
  }, []);

  // Fetch roles dynamically whenever the modal opens
  useEffect(() => {
    let isMounted = true;

    async function loadRoles() {
      if (!isOpen) return;

      setIsLoadingRoles(true);
      try {
        const response = await apiClient.getRoles();
        if (isMounted && response?.success && Array.isArray(response.data) && response.data.length > 0) {
          const opts: SelectOption[] = response.data.map((r: UserRoleDto) => ({
            value: r.id,
            label: r.name,
          }));
          setRoleOptions(opts);
          // Default to 'User' (id=2) or first available
          const defaultOpt = opts.find((o) => o.label.toLowerCase() === "user") || opts[0];
          setRoleId(defaultOpt.value);
        } else if (isMounted) {
          setRoleOptions(DEFAULT_ROLE_OPTIONS);
          setRoleId(2);
        }
      } catch {
        if (isMounted) {
          // Fallback to default roles if fetch fails
          setRoleOptions(DEFAULT_ROLE_OPTIONS);
          setRoleId(2);
        }
      } finally {
        if (isMounted) {
          setIsLoadingRoles(false);
        }
      }
    }

    if (isOpen) {
      resetForm();
      loadRoles();
    }
  }, [isOpen, resetForm]);

  // Form validation
  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = "Full name is required";
    }

    if (!email.trim()) {
      errors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Please enter a valid email address";
    }

    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    } else if (password.trim().length === 0) {
      errors.password = "Password cannot consist solely of whitespace";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Confirm password is required";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (!roleId) {
      errors.roleId = "Role is required";
    }

    const activeOrgs = selectedOrgIds.length > 0 ? selectedOrgIds : organizationId ? [organizationId] : [];
    if (activeOrgs.length === 0) {
      errors.organizationId = "Please select at least one organization from the list";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRoleChange = (newRoleId: number) => {
    setRoleId(newRoleId);
    if (validationErrors.roleId) {
      setValidationErrors((prev) => ({ ...prev, roleId: "" }));
    }
    // When role is Admin (roleId === 1), auto-select all organizations if none selected
    if (newRoleId === 1 && allOrgs.length > 0 && selectedOrgIds.length === 0) {
      const allIds = allOrgs.map((o) => String(o.id));
      setSelectedOrgIds(allIds);
      setOrganizationId(allIds[0] || "");
      if (validationErrors.organizationId) {
        setValidationErrors((prev) => ({ ...prev, organizationId: "" }));
      }
    }
  };

  const handleSubmit = async (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
    }
    setSubmitError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const activeOrgs = selectedOrgIds.length > 0 ? selectedOrgIds : organizationId ? [organizationId] : [];
      const primaryOrg = activeOrgs[0] || organizationId;

      const response = await apiClient.createUser({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        organizationId: primaryOrg,
        organizationIds: activeOrgs,
        roleId: Number(roleId),
      });

      if (response && response.success === false) {
        throw new Error(response.error || "Failed to create user");
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setSubmitError(err.message || "An error occurred while creating the user");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title="Add New User"
      description="Register a new user account with assigned organization and system role."
      size="lg"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={handleModalClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            leftIcon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
          >
            Create User
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {submitError && (
          <Alert variant="error" onDismiss={() => setSubmitError(null)}>
            {submitError}
          </Alert>
        )}

        {/* Full Name & Email */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            required
            id="new-user-fullname"
            placeholder="Jane Doe"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (validationErrors.fullName) {
                setValidationErrors((prev) => ({ ...prev, fullName: "" }));
              }
            }}
            error={validationErrors.fullName}
            disabled={isSubmitting}
          />

          <Input
            label="Email Address"
            type="email"
            required
            id="new-user-email"
            placeholder="jane.doe@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (validationErrors.email) {
                setValidationErrors((prev) => ({ ...prev, email: "" }));
              }
            }}
            error={validationErrors.email}
            disabled={isSubmitting}
          />
        </div>

        {/* Password & Confirm Password */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            required
            id="new-user-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (validationErrors.password) {
                setValidationErrors((prev) => ({ ...prev, password: "" }));
              }
            }}
            error={validationErrors.password}
            helperText="At least 8 characters"
            disabled={isSubmitting}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-gray-600 focus:outline-none"
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            }
          />

          <Input
            label="Confirm Password"
            type={showPassword ? "text" : "password"}
            required
            id="new-user-confirm-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (validationErrors.confirmPassword) {
                setValidationErrors((prev) => ({ ...prev, confirmPassword: "" }));
              }
            }}
            error={validationErrors.confirmPassword}
            disabled={isSubmitting}
          />
        </div>

        {/* System Role Selector */}
        <div>
          <Select
            label="System Access Role"
            required
            id="new-user-role"
            value={roleId}
            onChange={(e) => handleRoleChange(Number(e.target.value))}
            options={roleOptions}
            error={validationErrors.roleId}
            disabled={isSubmitting || isLoadingRoles}
            helperText={
              isLoadingRoles
                ? "Loading available roles..."
                : "Determines permission level within the dashboard."
            }
          />
        </div>

        {/* Organization Tree Selector with Multiple Checkboxes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Assigned Organizations (Multiple Checkboxes) <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <p className="text-xs text-gray-500 mb-2">
            {Number(roleId) === 1
              ? "Select all organizations or check specific organizations for this Administrator."
              : "Check one or more organization branches to assign to this User."}
          </p>
          <OrganizationTreeSelector
            multiSelect={true}
            selectedIds={selectedOrgIds}
            value={organizationId}
            organizations={allOrgs.length > 0 ? allOrgs : undefined}
            onChangeMultiple={(ids) => {
              setSelectedOrgIds(ids);
              setOrganizationId(ids[0] || "");
              if (validationErrors.organizationId) {
                setValidationErrors((prev) => ({ ...prev, organizationId: "" }));
              }
            }}
            onChange={(id) => {
              setOrganizationId(id);
              if (validationErrors.organizationId) {
                setValidationErrors((prev) => ({ ...prev, organizationId: "" }));
              }
            }}
            error={validationErrors.organizationId}
            disabled={isSubmitting}
          />
        </div>
      </form>
    </Modal>
  );
};

export default AddUserModal;
