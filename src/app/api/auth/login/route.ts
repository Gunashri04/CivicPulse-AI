import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const { email, password, demoRole } = body as {
      email?: string;
      password?: string;
      demoRole?: 'citizen' | 'officer' | 'admin';
    };

    let userRow;

    if (demoRole) {
      const demoEmail = `${demoRole}@civicpulse.gov.in`;
      const res = await query<{
        id: string;
        name: string;
        email: string;
        password_hash: string;
        role: 'citizen' | 'officer' | 'admin';
        department_code: string | null;
        preferred_language: string;
      }>('SELECT * FROM users WHERE email = $1 LIMIT 1', [demoEmail]);
      userRow = res.rows[0];
    } else {
      if (!email || !password) {
        return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
      }
      const res = await query<{
        id: string;
        name: string;
        email: string;
        password_hash: string;
        role: 'citizen' | 'officer' | 'admin';
        department_code: string | null;
        preferred_language: string;
      }>('SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1', [email]);
      userRow = res.rows[0];
      if (!userRow || !(await verifyPassword(password, userRow.password_hash))) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
      }
    }

    if (!userRow) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const sessionUser = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      department_code: userRow.department_code,
      preferred_language: userRow.preferred_language,
    };

    const token = await signSessionToken(sessionUser);
    const response = NextResponse.json({ user: sessionUser });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
