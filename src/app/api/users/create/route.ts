import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: 'Endpoint removed',
      details: 'Use /api/register for account creation.',
    },
    { status: 410 }
  );
}
