import { organizationRepository } from '../repositories/organization.repository';
import { CreateOrganizationInput, UpdateOrganizationInput } from '../dto/organization.dto';
import { Organization } from '../models/Organization';

export class OrganizationService {
  async getAllOrganizations(): Promise<Organization[]> {
    return await organizationRepository.findAll();
  }

  async getOrganizationById(id: string): Promise<Organization | null> {
    return await organizationRepository.findById(id);
  }

  async createOrganization(data: CreateOrganizationInput): Promise<Organization> {
    return await organizationRepository.create(data);
  }

  async updateOrganization(id: string, data: UpdateOrganizationInput): Promise<Organization | null> {
    return await organizationRepository.update(id, data);
  }

  async deleteOrganization(id: string): Promise<boolean> {
    return await organizationRepository.delete(id);
  }
}

export const organizationService = new OrganizationService();
