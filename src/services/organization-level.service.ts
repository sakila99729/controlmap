import { organizationLevelRepository } from '../repositories/organization-level.repository';
import { CreateOrganizationLevelInput, UpdateOrganizationLevelInput } from '../dto/organization-level.dto';
import { OrganizationLevel } from '../models/OrganizationLevel';

export class OrganizationLevelService {
  async getAllLevels(): Promise<OrganizationLevel[]> {
    return await organizationLevelRepository.findAll();
  }

  async createLevel(data: CreateOrganizationLevelInput): Promise<OrganizationLevel> {
    return await organizationLevelRepository.create(data);
  }

  async updateLevel(id: number, data: UpdateOrganizationLevelInput): Promise<OrganizationLevel | null> {
    return await organizationLevelRepository.update(id, data);
  }

  async deleteLevel(id: number): Promise<boolean> {
    return await organizationLevelRepository.delete(id);
  }
}

export const organizationLevelService = new OrganizationLevelService();
