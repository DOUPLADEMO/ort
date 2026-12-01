import { NextResponse } from 'next/server';
import { AUTH_COOKIE, expectedToken, safeEqual } from '@/lib/auth';

export async function POST(req: Request) {
  const token = await expectedToken();
  if (!token) {
    return NextResponse.json({ error: 'A jelszó nincs beállítva a szerveren (APP_PASSWORD).' }, { status: 500 });
  }
  let password = '';
  try {
    password = String((await req.json()).password || '');
  } catch {}
  const secret = process.env.AUTH_SECRET || 'ort-etikai-asszisztens';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}:${password}`));
  const given = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  if (!safeEqual(given, token)) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'Hibás jelszó.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
