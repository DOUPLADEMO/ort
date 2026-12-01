'use client';

import { useState } from 'react';

export default function Login() {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr('');
          const r = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: pw }),
          });
          if (r.ok) window.location.href = '/';
          else setErr((await r.json().catch(() => ({}))).error || 'Hibás jelszó.');
          setBusy(false);
        }}
      >
        <img src="/ort-logo.png" alt="Önszabályozó Reklám Testület" />
        <h1>Etikai Asszisztens</h1>
        <p>Zárt teszt. A belépéshez add meg a jelszót.</p>
        <input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Jelszó" aria-label="Jelszó" />
        {err && <div className="err">{err}</div>}
        <button disabled={busy || !pw}>{busy ? 'Ellenőrzés…' : 'Belépés'}</button>
      </form>
    </main>
  );
}
