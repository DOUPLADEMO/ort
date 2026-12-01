import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE, expectedToken, safeEqual } from './lib/auth';

// Minden oldal és API jelszó mögött van, kivéve a belépést és a statikus fájlokat.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/login' || pathname === '/api/login') return NextResponse.next();

  const token = await expectedToken();
  const cookie = req.cookies.get(AUTH_COOKIE)?.value || '';
  const ok = token !== null && safeEqual(cookie, token);
  if (ok) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Belépés szükséges.' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.png|ort-logo.png|robots.txt).*)'],
};
