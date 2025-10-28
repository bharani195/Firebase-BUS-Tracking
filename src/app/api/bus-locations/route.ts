import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestBusLocationByBusId,
  getLatestBusLocations,
  recordBusLocation,
  deleteBusLocationsByBusId,
} from '@/lib/services/bus-location.service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const busId = searchParams.get('busId');

    if (busId) {
      const location = await getLatestBusLocationByBusId(busId);
      return NextResponse.json({
        success: true,
        data: location ? [location] : [],
      });
    }

    const locations = await getLatestBusLocations();
    return NextResponse.json({
      success: true,
      data: locations,
    });
  } catch (error) {
    console.error('Failed to fetch bus locations:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bus locations' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const { busId, latitude, longitude, timestamp, apiKey } = payload ?? {};

    if (process.env.DRIVER_LOCATION_API_KEY) {
      if (typeof apiKey !== 'string' || apiKey !== process.env.DRIVER_LOCATION_API_KEY) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
    }

    if (typeof busId !== 'string' || !busId.trim()) {
      return NextResponse.json(
        { success: false, error: 'busId is required' },
        { status: 400 }
      );
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { success: false, error: 'latitude and longitude must be valid numbers' },
        { status: 400 }
      );
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { success: false, error: 'latitude or longitude out of range' },
        { status: 400 }
      );
    }

    let parsedTimestamp: Date | undefined;

    if (timestamp !== undefined && timestamp !== null) {
      const candidate = new Date(timestamp);
      if (Number.isNaN(candidate.getTime())) {
        return NextResponse.json(
          { success: false, error: 'timestamp must be a valid date' },
          { status: 400 }
        );
      }
      parsedTimestamp = candidate;
    }

    const record = await recordBusLocation({
      busId: busId.trim(),
      latitude: lat,
      longitude: lng,
      timestamp: parsedTimestamp,
    });

    return NextResponse.json({ success: true, data: record }, { status: 201 });
  } catch (error) {
    console.error('Failed to record bus location:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to record bus location' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const busIdParam = searchParams.get('busId');
    const apiKeyParam = searchParams.get('apiKey') ?? request.headers.get('x-api-key');
    const busId = busIdParam?.trim();

    if (!busId) {
      return NextResponse.json(
        { success: false, error: 'busId is required' },
        { status: 400 }
      );
    }

    if (process.env.DRIVER_LOCATION_API_KEY) {
      if (apiKeyParam !== process.env.DRIVER_LOCATION_API_KEY) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
    }

    const deleted = await deleteBusLocationsByBusId(busId);

    return NextResponse.json({ success: true, deleted });
  } catch (error) {
    console.error('Failed to delete bus locations:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete bus locations' },
      { status: 500 }
    );
  }
}
