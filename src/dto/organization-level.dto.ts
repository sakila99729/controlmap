import { z } from 'zod';

export const CreateOrganizationLevelDto = z.object({
  level_name: z.string().min(1, 'Level name is required').max(50, 'Level name must be 50 characters or less'),
  rank_order: z.number().int('Rank order must be an integer'),
  description: z.string().max(255, 'Description must be 255 characters or less').optional().nullable(),
});

export type CreateOrganizationLevelInput = z.infer<typeof CreateOrganizationLevelDto>;

export const UpdateOrganizationLevelDto = CreateOrganizationLevelDto.partial();

export type UpdateOrganizationLevelInput = z.infer<typeof UpdateOrganizationLevelDto>;
