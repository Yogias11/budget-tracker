import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useAuth } from '../auth/AuthProvider';
import { useOnline } from '../lib/useOnline';
import { jumlahTertunda, kirimAntrean } from '../lib/outbox';
import { useQueryClient } from '@tanstack/react-query';
import { IconButton } from './ui';
import { LatarEmoji } from './LatarEmoji';

const menu: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Dashboard', icon: 'home' },
  { to: '/transaksi', label: 'Transaksi', icon: 'list' },
  { to: '/laporan', label: 'Laporan', icon: 'chart' },
  { to: '/setup', label: 'Set Up', icon: 'settings' },
];

export function AppShell() {
  const { user, keluar } = useAuth();
  const online = useOnline();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tertunda, setTertunda] = useState(0);

  // Kirim antrean offline begitu koneksi kembali.
  useEffect(() => {
    let batal = false;
    async function jalan() {
      const n = await jumlahTertunda();
      if (!batal) setTertunda(n);
      if (n > 0 && online && user) {
        const hasil = await kirimAntrean(user.id);
        if (hasil.terkirim > 0) {
          qc.invalidateQueries();
          if (!batal) setTertunda(await jumlahTertunda());
        }
      }
    }
    void jalan();
    const t = setInterval(() => void jalan(), 30_000);
    return () => {
      batal = true;
      clearInterval(t);
    };
  }, [online, user, qc]);

  return (
    <div className="shell">
      <LatarEmoji />
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">BT</span>
          <span style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 700, fontSize: 15, lineHeight: '18px' }}>Budget Tracker</span>
            <span style={{ fontSize: 11, lineHeight: '14px', color: 'var(--color-text-secondary)' }}>
              Catatan keuangan pribadi
            </span>
          </span>
        </NavLink>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {tertunda > 0 ? (
            <span
              title={`${tertunda} transaksi menunggu dikirim`}
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: 9999,
                background: 'var(--color-badge-warning-bg)',
                color: 'var(--color-badge-warning-text)',
              }}
            >
              {tertunda} menunggu
            </span>
          ) : null}
          <IconButton
            label="Keluar"
            name="logout"
            onClick={async () => {
              await keluar();
              navigate('/masuk', { replace: true });
            }}
          />
        </div>
      </header>

      {!online ? (
        <div className="offline-bar" role="status">
          <Icon name="offline" size={16} />
          Sedang offline. Transaksi tetap bisa dicatat dan akan dikirim otomatis nanti.
        </div>
      ) : null}

      <div className="body">
        <nav className="sidebar" aria-label="Menu utama">
          {menu.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.to === '/'} className="navitem">
              <Icon name={m.icon} size={20} />
              {m.label}
            </NavLink>
          ))}
        </nav>

        <main className="main">
          <Outlet />
        </main>
      </div>

      <button type="button" className="fab" onClick={() => navigate('/transaksi/baru')}>
        <Icon name="plus" size={18} />
        Catat
      </button>

      <nav className="bottomnav" aria-label="Menu utama">
        {menu.map((m) => (
          <NavLink key={m.to} to={m.to} end={m.to === '/'} className="navitem">
            <Icon name={m.icon} size={20} />
            {m.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
