"use client";

import React from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";

export type AlertVariant = "success" | "error" | "warning" | "info";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  onDismiss?: () => void;
  showIcon?: boolean;
}

const variantStyles: Record<
  AlertVariant,
  {
    container: string;
    icon: string;
    iconComponent: React.ElementType;
  }
> = {
  success: {
    container: "bg-green-50 border-green-200 text-green-800",
    icon: "text-green-600",
    iconComponent: CheckCircle2,
  },
  error: {
    container: "bg-red-50 border-red-200 text-red-800",
    icon: "text-red-600",
    iconComponent: AlertCircle,
  },
  warning: {
    container: "bg-amber-50 border-amber-200 text-amber-800",
    icon: "text-amber-600",
    iconComponent: AlertTriangle,
  },
  info: {
    container: "bg-blue-50 border-blue-200 text-blue-800",
    icon: "text-blue-600",
    iconComponent: Info,
  },
};

export const Alert: React.FC<AlertProps> = ({
  variant = "info",
  title,
  children,
  onDismiss,
  showIcon = true,
  className = "",
  ...props
}) => {
  const config = variantStyles[variant];
  const IconComponent = config.iconComponent;

  return (
    <div
      role="alert"
      className={[
        "flex items-start gap-3 p-4 border rounded-xl text-sm transition-all shadow-xs",
        config.container,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {showIcon && (
        <div className={`shrink-0 mt-0.5 ${config.icon}`}>
          <IconComponent className="w-5 h-5" aria-hidden="true" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        {title && <h5 className="font-semibold text-sm mb-0.5 leading-snug">{title}</h5>}
        <div className="text-sm opacity-90 leading-relaxed">{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-1 -mr-1 -mt-1 rounded-lg hover:bg-black/5 transition-colors focus:outline-none focus:ring-2 focus:ring-current cursor-pointer"
          aria-label="Dismiss alert"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default Alert;
