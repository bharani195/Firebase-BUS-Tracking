import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  deleteStudentLocation,
  getStudentLocation,
  recordStudentLocation,
} from '@/lib/services/student-location.service';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const requestedStudentId = searchParams.get('studentId')?.trim();
    const effectiveStudentId = requestedStudentId || (user.role === 'student' ? user.uid : null);

    if (!effectiveStudentId) {
      return NextResponse.json({ success: false, error: 'studentId is required' }, { status: 400 });
    }

    if (user.role === 'student' && user.uid !== effectiveStudentId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const location = await getStudentLocation(effectiveStudentId);

    return NextResponse.json({ success: true, data: location ? [location] : [] });
  } catch (error) {
    console.error('Failed to fetch student location:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch student location' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user || user.role !== 'student') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await request.json();
    const { latitude, longitude, timestamp } = payload ?? {};

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { success: false, error: 'latitude and longitude must be valid numbers' },
        { status: 400 },
      );
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { success: false, error: 'latitude or longitude out of range' },
        { status: 400 },
      );
    }

    let parsedTimestamp: Date | undefined;

    if (timestamp !== undefined && timestamp !== null) {
      const candidate = new Date(timestamp);
      if (Number.isNaN(candidate.getTime())) {
        return NextResponse.json(
          { success: false, error: 'timestamp must be a valid date' },
          { status: 400 },
        );
      }
      parsedTimestamp = candidate;
    }

    const record = await recordStudentLocation({
      studentId: user.uid,
      latitude: lat,
      longitude: lng,
      busId: user.busId ?? null,
      timestamp: parsedTimestamp,
    });

    return NextResponse.json({ success: true, data: record }, { status: 201 });
  } catch (error) {
    console.error('Failed to record student location:', error);
    return NextResponse.json({ success: false, error: 'Failed to record student location' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await getCurrentUser();

    if (!user || user.role !== 'student') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const deleted = await deleteStudentLocation(user.uid);
    return NextResponse.json({ success: true, deleted });
  } catch (error) {
    console.error('Failed to delete student location:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete student location' }, { status: 500 });
  }
}
