"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import OrganizationTreeSelector from "./OrganizationTreeSelector";

export default function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [selectedOrgIds, setSelectedOrgIds] = useState<string[]>([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = "Full name is required";
    }

    const emailTrimmed = email.trim();
    if (!emailTrimmed) {
      errors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      errors.email = "Please enter a valid email address";
    }

    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters in length";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Confirm password is required";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match";
    }

    const activeOrgs = selectedOrgIds.length > 0 ? selectedOrgIds : organizationId ? [organizationId] : [];
    if (activeOrgs.length === 0) {
      errors.organizationId = "Please select at least one organization from the list";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const activeOrgs = selectedOrgIds.length > 0 ? selectedOrgIds : organizationId ? [organizationId] : [];
      const primaryOrg = activeOrgs[0] || organizationId;

      const res = await register({
        email: email.trim().toLowerCase(),
        password,
        fullName: fullName.trim(),
        organizationId: primaryOrg,
        organizationIds: activeOrgs,
      } as any);

      const userOrgId =
        res?.user?.organization_id ||
        (res?.user as any)?.organizationId ||
        primaryOrg;

      router.push(`/dashboard?orgId=${userOrgId}`);
    } catch (err: any) {
      setServerError(
        err.message || "Registration failed. Please check your information and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Server Error Alert */}
      {serverError && (
        <div
          role="alert"
          className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-start space-x-2"
        >
          <svg
            className="w-5 h-5 text-red-500 shrink-0 mt-0.5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <span className="font-medium">{serverError}</span>
        </div>
      )}

      {/* Full Name */}
      <div>
        <label
          htmlFor="fullName"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Full Name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (fieldErrors.fullName) {
              setFieldErrors((prev) => ({ ...prev, fullName: "" }));
            }
          }}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-blue-50 border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors text-gray-900 placeholder-gray-400"
          placeholder="e.g. Alex Johnson"
        />
        {fieldErrors.fullName && (
          <p className="text-xs text-red-600 mt-1 font-medium">
            {fieldErrors.fullName}
          </p>
        )}
      </div>

      {/* Email Address */}
      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Email Address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: "" }));
            }
          }}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-blue-50 border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors text-gray-900 placeholder-gray-400"
          placeholder="alex@company.com"
        />
        {fieldErrors.email && (
          <p className="text-xs text-red-600 mt-1 font-medium">
            {fieldErrors.email}
          </p>
        )}
      </div>

      {/* Password */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label
            htmlFor="password"
            className="block text-sm font-medium text-gray-700"
          >
            Password
          </label>
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="text-xs text-purple-600 hover:text-purple-800 font-medium focus:outline-none"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? "Hide" : "Show"} Password
          </button>
        </div>
        <input
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: "" }));
            }
          }}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-blue-50 border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors text-gray-900 placeholder-gray-400"
          placeholder="At least 8 characters"
        />
        {fieldErrors.password && (
          <p className="text-xs text-red-600 mt-1 font-medium">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {/* Confirm Password */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-gray-700"
          >
            Confirm Password
          </label>
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="text-xs text-purple-600 hover:text-purple-800 font-medium focus:outline-none"
            aria-label={
              showConfirmPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
          >
            {showConfirmPassword ? "Hide" : "Show"}
          </button>
        </div>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type={showConfirmPassword ? "text" : "password"}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (fieldErrors.confirmPassword) {
              setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
            }
          }}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-blue-50 border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-colors text-gray-900 placeholder-gray-400"
          placeholder="Re-enter your password"
        />
        {fieldErrors.confirmPassword && (
          <p className="text-xs text-red-600 mt-1 font-medium">
            {fieldErrors.confirmPassword}
          </p>
        )}
      </div>

      {/* Organization Tree Selector */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Assigned Organizations (Multiple Checkboxes)
        </label>
        <OrganizationTreeSelector
          multiSelect={true}
          selectedIds={selectedOrgIds}
          value={organizationId}
          disabled={isSubmitting}
          onChangeMultiple={(ids) => {
            setSelectedOrgIds(ids);
            setOrganizationId(ids[0] || "");
            if (fieldErrors.organizationId) {
              setFieldErrors((prev) => ({ ...prev, organizationId: "" }));
            }
          }}
          onChange={(id) => {
            setOrganizationId(id);
            if (fieldErrors.organizationId) {
              setFieldErrors((prev) => ({ ...prev, organizationId: "" }));
            }
          }}
          error={fieldErrors.organizationId}
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 px-4 bg-purple-700 hover:bg-purple-800 text-white font-medium rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors disabled:opacity-60 flex items-center justify-center space-x-2 mt-6 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <svg
              className="w-4 h-4 animate-spin text-white"
              fill="none"
              viewBox="0 0 24 24"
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
            <span>Creating account...</span>
          </>
        ) : (
          <span>Create Account</span>
        )}
      </button>

      {/* Navigation to Login */}
      <div className="text-center text-sm text-gray-600 pt-3">
        <span>Already have an account? </span>
        <Link
          href="/"
          className="font-semibold text-purple-600 hover:text-purple-800 transition-colors focus:outline-none focus:underline"
        >
          Sign in
        </Link>
      </div>
    </form>
  );
}
