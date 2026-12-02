import { z } from 'zod';

export const CreateOrganizationDto = z.object({
  name: z.string().min(1, 'Name is required').max(150, 'Name must be 150 characters or less'),
  code: z.string().min(1, 'Code is required').max(50, 'Code must be 50 characters or less'),
  level_id: z.number().int().positive('Level ID must be a positive integer'),
  parent_id: z.string().optional().nullable(),
  lineage_path: z.string().max(500).optional().nullable(),
  url_connection_name: z
    .string()
    .max(255, 'URL Connection Name must be 255 characters or less')
    .optional()
    .nullable(),
  status: z.string().min(1, 'Status is required').max(20, 'Status must be 20 characters or less'),
});

export type CreateOrganizationInput = z.infer<typeof CreateOrganizationDto>;

export const UpdateOrganizationDto = CreateOrganizationDto.partial();

export type UpdateOrganizationInput = z.infer<typeof UpdateOrganizationDto>;
