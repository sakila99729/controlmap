import React from "react";
import { Loader2 } from "lucide-react";

export type BadgeVariant =
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "purple";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

const variantStyles: Record<BadgeVariant, string> = {
  primary: "bg-purple-100 text-purple-700 border-purple-200",
  secondary: "bg-indigo-100 text-indigo-700 border-indigo-200",
  success: "bg-green-100 text-green-700 border-green-200",
  warning: "bg-amber-100 text-amber-800 border-amber-200",
  danger: "bg-red-100 text-red-700 border-red-200",
  neutral: "bg-gray-100 text-gray-700 border-gray-200",
  purple: "bg-purple-100 text-purple-800 border-purple-200",
};

const dotStyles: Record<BadgeVariant, string> = {
  primary: "bg-purple-600",
  secondary: "bg-indigo-600",
  success: "bg-green-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  neutral: "bg-gray-400",
  purple: "bg-purple-600",
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "neutral",
  dot = false,
  className = "",
  ...props
}) => {
  return (
    <span
      className={[
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
        variantStyles[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full mr-1.5 shrink-0 ${dotStyles[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
};

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: "Active" | "Inactive" | string;
  showDot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  showDot = true,
  className = "",
  ...props
}) => {
  const isActive = status?.toLowerCase() === "active";
  const variant: BadgeVariant = isActive ? "success" : "neutral";

  return (
    <Badge variant={variant} dot={showDot} className={className} {...props}>
      {status}
    </Badge>
  );
};

export interface LevelBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  levelName?: string;
  rank?: number;
}

export const LevelBadge: React.FC<LevelBadgeProps> = ({
  levelName,
  rank,
  className = "",
  ...props
}) => {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {levelName && <span>{levelName}</span>}
      {rank !== undefined && (
        <span className="bg-purple-200/80 text-purple-900 px-1.5 py-0.2 rounded-full text-[10px]">
          Rank {rank}
        </span>
      )}
    </span>
  );
};

export interface ConnectionBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  connected?: boolean;
  isLoading?: boolean;
  status?: string;
  className?: string;
}

export const ConnectionBadge: React.FC<ConnectionBadgeProps> = ({
  connected,
  isLoading = false,
  status,
  className = "",
  ...props
}) => {
  if (isLoading) {
    return (
      <Badge
        variant="neutral"
        className={className}
        {...props}
      >
        <Loader2 className="w-3 h-3 animate-spin mr-1.5 shrink-0 text-gray-500" aria-hidden="true" />
        Checking...
      </Badge>
    );
  }

  const isConnected =
    typeof connected === "boolean"
      ? connected
      : status?.toLowerCase() === "connected";

  if (isConnected) {
    return (
      <Badge variant="success" dot={true} className={className} {...props}>
        Connected
      </Badge>
    );
  }

  return (
    <Badge variant="neutral" dot={true} className={className} {...props}>
      Not Connected
    </Badge>
  );
};

export default Badge;
