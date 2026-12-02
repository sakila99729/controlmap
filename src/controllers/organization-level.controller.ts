import { NextRequest, NextResponse } from 'next/server';
import { organizationLevelService } from '../services/organization-level.service';
import { CreateOrganizationLevelDto, UpdateOrganizationLevelDto } from '../dto/organization-level.dto';
import { z } from 'zod';

export class OrganizationLevelController {
  async getAll(req: NextRequest) {
    try {
      const levels = await organizationLevelService.getAllLevels();
      return NextResponse.json(levels, { status: 200 });
    } catch (error) {
      console.error('Error fetching organization levels:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }

  async create(req: NextRequest) {
    try {
      const body = await req.json();
      const validatedData = CreateOrganizationLevelDto.parse(body);
      const newLevel = await organizationLevelService.createLevel(validatedData);
      return NextResponse.json(newLevel, { status: 201 });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: 'Validation Error', details: error.issues }, { status: 400 });
      }
      console.error('Error creating organization level:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }

  async update(req: NextRequest, { params }: { params: { id: string } }) {
    try {
      const id = parseInt(params.id, 10);
      if (isNaN(id)) {
        return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
      }
      
      const body = await req.json();
      const validatedData = UpdateOrganizationLevelDto.parse(body);
      const updatedLevel = await organizationLevelService.updateLevel(id, validatedData);
      
      if (!updatedLevel) {
         return NextResponse.json({ error: 'Organization level not found' }, { status: 404 });
      }
      
      return NextResponse.json(updatedLevel, { status: 200 });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: 'Validation Error', details: error.issues }, { status: 400 });
      }
      console.error('Error updating organization level:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }

  async remove(req: NextRequest, { params }: { params: { id: string } }) {
    try {
      const id = parseInt(params.id, 10);
      if (isNaN(id)) {
        return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
      }

      const success = await organizationLevelService.deleteLevel(id);
      if (!success) {
        return NextResponse.json({ error: 'Organization level not found' }, { status: 404 });
      }

      return new NextResponse(null, { status: 204 });
    } catch (error) {
      console.error('Error deleting organization level:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }
}

export const organizationLevelController = new OrganizationLevelController();
