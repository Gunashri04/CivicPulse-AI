import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  try {
    await ensureSeeded();
    const session = await getSessionUser();
    const res = session
      ? await query(
          `SELECT * FROM notifications WHERE user_id = $1 OR user_id IS NULL ORDER BY created_at DESC LIMIT 20`,
          [session.id]
        )
      : await query(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT 10`);

    return NextResponse.json({ notifications: res.rows });
  } catch (err) {
    console.error('GET /api/notifications error:', err);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.id) {
      await query('UPDATE notifications SET is_read = TRUE WHERE id = $1', [body.id]);
    } else {
      const session = await getSessionUser();
      if (session) {
        await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [session.id]);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/notifications error:', err);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
