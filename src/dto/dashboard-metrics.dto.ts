import { z } from 'zod';

/**
 * Validation schema for Dashboard Metrics queries.
 * Validates that organizationId is present and consists of digits (positive integer).
 */
export const DashboardMetricsQueryDto = z.object({
  organizationId: z
    .string()
    .trim()
    .min(1, 'Organization ID is required')
    .regex(/^\d+$/, 'Organization ID must be a positive integer'),
});

export type DashboardMetricsQueryInput = z.infer<typeof DashboardMetricsQueryDto>;
