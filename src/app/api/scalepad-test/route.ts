import { NextRequest, NextResponse } from 'next/server';
import { scalepadService } from '@/services/scalepad.service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url_connection_name } = body;

    if (!url_connection_name || typeof url_connection_name !== 'string' || url_connection_name.trim() === '') {
      return NextResponse.json({ error: 'URL connection name is required' }, { status: 400 });
    }

    const result = await scalepadService.getClientHealth(url_connection_name);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Error testing ScalePad health:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
