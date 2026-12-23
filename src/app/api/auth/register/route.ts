import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const { name, email, phone, password, preferred_language } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 });
    }

    const existing = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const inserted = await query<{
      id: string;
      name: string;
      email: string;
      role: 'citizen' | 'officer' | 'admin';
      department_code: string | null;
      preferred_language: string;
    }>(
      `INSERT INTO users (name, email, phone, password_hash, role, preferred_language)
       VALUES ($1, $2, $3, $4, 'citizen', $5)
       RETURNING id, name, email, role, department_code, preferred_language`,
      [name.trim(), email.trim().toLowerCase(), phone || null, passwordHash, preferred_language || 'en']
    );

    const user = inserted.rows[0];
    const token = await signSessionToken(user);
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}
