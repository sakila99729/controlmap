/**
 * System Role DTO and Serializer
 * File: src/dto/role.dto.ts
 */

export interface UserRoleDto {
  id: number;
  name: string;
  description?: string | null;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
}

/**
 * Transforms a raw role database record or model instance into UserRoleDto.
 */
export function toUserRoleDto(role: any): UserRoleDto {
  const createdAt = role.created_at
    ? typeof role.created_at === 'string'
      ? role.created_at
      : new Date(role.created_at).toISOString()
    : new Date().toISOString();

  const updatedAt = role.updated_at
    ? typeof role.updated_at === 'string'
      ? role.updated_at
      : new Date(role.updated_at).toISOString()
    : createdAt;

  return {
    id: Number(role.id),
    name: String(role.name),
    description: role.description || null,
    created_at: createdAt,
    createdAt: createdAt,
    updated_at: updatedAt,
    updatedAt: updatedAt,
  };
}
