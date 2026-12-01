// Egyetlen jelszavas zár. A süti a jelszó + AUTH_SECRET SHA-256 kivonata, így
// a jelszó sosem kerül a böngészőbe, és jelszócserénél minden munkamenet érvénytelen lesz.
// Edge (middleware) és Node futtatókörnyezetben is működik (Web Crypto).

export const AUTH_COOKIE = 'ort_auth';

export async function expectedToken(): Promise<string | null> {
  const password = process.env.APP_PASSWORD;
  if (!password) return null;
  const secret = process.env.AUTH_SECRET || 'ort-etikai-asszisztens';
  const bytes = new TextEncoder().encode(`${secret}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Állandó idejű összehasonlítás
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
