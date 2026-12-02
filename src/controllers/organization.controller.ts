import { NextRequest, NextResponse } from 'next/server';
import { organizationService } from '../services/organization.service';
import { scalepadService } from '../services/scalepad.service';
import { CreateOrganizationDto, UpdateOrganizationDto } from '../dto/organization.dto';
import { z } from 'zod';

export class OrganizationController {
  async getAll(req: NextRequest) {
    try {
      const organizations = await organizationService.getAllOrganizations();
      return NextResponse.json(organizations, { status: 200 });
    } catch (error) {
      console.error('Error fetching organizations:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }

  async create(req: NextRequest) {
    try {
      const body = await req.json();
      const validatedData = CreateOrganizationDto.parse(body);
      const newOrganization = await organizationService.createOrganization(validatedData);
      return NextResponse.json(newOrganization, { status: 201 });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: 'Validation Error', details: error.issues }, { status: 400 });
      }
      console.error('Error creating organization:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }

  async update(req: NextRequest, { params }: { params: { id: string } }) {
    try {
      const id = params.id;
      const body = await req.json();
      const validatedData = UpdateOrganizationDto.parse(body);
      const updatedOrganization = await organizationService.updateOrganization(id, validatedData);
      
      if (!updatedOrganization) {
        return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
      }

      return NextResponse.json(updatedOrganization, { status: 200 });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: 'Validation Error', details: error.issues }, { status: 400 });
      }
      console.error('Error updating organization:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }

  async remove(req: NextRequest, { params }: { params: { id: string } }) {
    try {
      const id = params.id;
      const deleted = await organizationService.deleteOrganization(id);
      
      if (!deleted) {
        return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
      }

      return new NextResponse(null, { status: 204 });
    } catch (error) {
      console.error('Error deleting organization:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }

  async getScalePadHealth(req: NextRequest, { params }: { params: { id: string } }): Promise<NextResponse> {
    try {
      const id = params?.id;
      if (!id || typeof id !== 'string' || id.trim() === '') {
        return NextResponse.json({ error: 'Invalid organization ID' }, { status: 400 });
      }

      const organization = await organizationService.getOrganizationById(id);
      if (!organization) {
        return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
      }

      const result = await scalepadService.getClientHealth(organization.url_connection_name);
      return NextResponse.json(result, { status: 200 });
    } catch (error) {
      console.error('Error fetching ScalePad health:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }
}

export const organizationController = new OrganizationController();
