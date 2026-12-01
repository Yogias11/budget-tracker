import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './styles/tokens.css';
import './styles/app.css';

import App from './App';
import { konfigurasiLengkap } from './lib/supabase';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
      // Saat offline, tampilkan data terakhir yang ada, jangan gagal.
      networkMode: 'offlineFirst',
    },
    mutations: { networkMode: 'offlineFirst' },
  },
});

function KonfigurasiBelumLengkap() {
  return (
    <div
      style={{
        minHeight: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        style={{
          maxWidth: 520,
          padding: 24,
          borderRadius: 16,
          background: 'var(--color-bg-default)',
          boxShadow: 'inset 0 0 0 1px var(--color-border-default)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <h1 style={{ fontWeight: 700, fontSize: 20, lineHeight: '28px' }}>
          Aplikasi belum tersambung ke Supabase
        </h1>
        <p style={{ fontSize: 14, lineHeight: '20px', color: 'var(--color-text-secondary)' }}>
          Dua environment variable di bawah ini belum terbaca saat build. Keduanya harus
          diisi di <strong>pengaturan hosting</strong>, bukan di kode, lalu build dijalankan
          ulang — nilainya dipanggang ke dalam bundel saat build, bukan dibaca saat halaman
          dibuka.
        </p>
        <ul
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'var(--color-bg-subtle)',
            fontSize: 13,
          }}
        >
          <li>
            <code>VITE_SUPABASE_URL</code>{' '}
            <span style={{ color: 'var(--color-text-secondary)' }}>
              — Supabase → Project Settings → Data API → Project URL
            </span>
          </li>
          <li>
            <code>VITE_SUPABASE_ANON_KEY</code>{' '}
            <span style={{ color: 'var(--color-text-secondary)' }}>
              — Project Settings → API Keys → publishable
            </span>
          </li>
        </ul>
        <p style={{ fontSize: 13, lineHeight: '18px', color: 'var(--color-text-secondary)' }}>
          Vercel: Settings → Environment Variables. Cloudflare Workers: Settings → Build →
          Build variables and secrets. Di komputer sendiri: salin <code>.env.example</code>{' '}
          jadi <code>.env</code>.
        </p>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {konfigurasiLengkap ? (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    ) : (
      <KonfigurasiBelumLengkap />
    )}
  </StrictMode>,
);
