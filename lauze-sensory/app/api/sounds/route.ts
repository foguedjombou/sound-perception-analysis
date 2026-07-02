import { NextResponse } from 'next/server';
import { loadSounds } from '@/lib/sounds';

export async function GET() {
  const sounds = loadSounds();
  return NextResponse.json(sounds);
}
