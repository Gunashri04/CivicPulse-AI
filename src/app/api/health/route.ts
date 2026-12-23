import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function GET() {
  try {
    await ensureSeeded();
    const res = await query<{ now: string }>('SELECT NOW()::text as now');
    return NextResponse.json({
      status: 'ok',
      database: 'postgresql',
      timestamp: res.rows[0]?.now,
    });
  } catch (err) {
    console.error('Health check failed:', err);
    return NextResponse.json({ status: 'error', message: 'Database unavailable' }, { status: 500 });
  }
}
