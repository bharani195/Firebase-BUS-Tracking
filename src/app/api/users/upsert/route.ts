import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: 'Endpoint removed',
      details: 'Google sign-in is currently disabled. Contact the administrator to enable OAuth.',
    },
    { status: 410 }
  );
}
