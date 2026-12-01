import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Button, Field, PesanGalat, TextInput } from '../components/ui';
import { Icon } from '../components/Icon';

type Mode = 'password' | 'magic';

export function Masuk() {
  const [mode, setMode] = useState<Mode>('password');
  const [daftar, setDaftar] = useState(false);
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setInfo(null);
    setSibuk(true);
    try {
      if (mode === 'magic') {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setInfo('Tautan masuk sudah dikirim. Cek kotak masuk email Anda.');
      } else if (daftar) {
        const { error } = await supabase.auth.signUp({ email, password: sandi });
        if (error) throw error;
        setInfo('Akun dibuat. Kalau diminta, konfirmasi dulu lewat email, lalu masuk.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: sandi });
        if (error) throw error;
      }
    } catch (err) {
      setGalat(err instanceof Error ? err.message : String(err));
    } finally {
      setSibuk(false);
    }
  }

  async function lupaSandi() {
    setGalat(null);
    setInfo(null);
    if (!email) {
      setGalat('Isi email dulu, lalu klik lupa password.');
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) setGalat(error.message);
    else setInfo('Tautan atur ulang password sudah dikirim ke email Anda.');
  }

  return (
    <div
      style={{
        minHeight: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="brand-mark" style={{ width: 44, height: 44, borderRadius: 12, fontSize: 16 }}>
            BT
          </span>
          <div>
            <h1 style={{ fontWeight: 700, fontSize: 22, lineHeight: '30px' }}>Budget Tracker</h1>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Catatan keuangan pribadi</p>
          </div>
        </div>

        <form
          onSubmit={kirim}
          style={{
            padding: 24,
            borderRadius: 16,
            background: 'var(--color-bg-default)',
            boxShadow: 'inset 0 0 0 1px var(--color-border-default)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <h2 style={{ fontWeight: 600, fontSize: 18, lineHeight: '26px' }}>
            {mode === 'magic' ? 'Masuk tanpa password' : daftar ? 'Buat akun' : 'Masuk'}
          </h2>

          <Field label="Email" htmlFor="email">
            <TextInput
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
            />
          </Field>

          {mode === 'password' ? (
            <Field label="Password" htmlFor="sandi" hint={daftar ? 'Minimal 6 karakter.' : undefined}>
              <TextInput
                id="sandi"
                type="password"
                required
                minLength={6}
                autoComplete={daftar ? 'new-password' : 'current-password'}
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
          ) : null}

          {galat ? <PesanGalat error={galat} /> : null}
          {info ? (
            <div
              role="status"
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                background: 'var(--color-bg-success-subtle)',
                color: 'var(--color-text-success)',
                fontSize: 13,
                lineHeight: '18px',
              }}
            >
              {info}
            </div>
          ) : null}

          <Button type="submit" block loading={sibuk}>
            {mode === 'magic' ? 'Kirim tautan masuk' : daftar ? 'Daftar' : 'Masuk'}
          </Button>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'magic' ? 'password' : 'magic');
                setGalat(null);
                setInfo(null);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                minHeight: 44,
                border: 0,
                background: 'transparent',
                color: 'var(--color-text-link)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <Icon name="mail" size={16} />
              {mode === 'magic' ? 'Masuk pakai password' : 'Masuk lewat tautan email'}
            </button>

            {mode === 'password' ? (
              <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
                <button
                  type="button"
                  onClick={() => { setDaftar(!daftar); setGalat(null); setInfo(null); }}
                  style={{ border: 0, background: 'transparent', color: 'var(--color-text-link)', cursor: 'pointer', padding: 0 }}
                >
                  {daftar ? 'Sudah punya akun' : 'Belum punya akun'}
                </button>
                {!daftar ? (
                  <button
                    type="button"
                    onClick={lupaSandi}
                    style={{ border: 0, background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer', padding: 0 }}
                  >
                    Lupa password
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
