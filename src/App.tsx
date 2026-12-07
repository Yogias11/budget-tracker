import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { AppShell } from './components/AppShell';
import { Memuat } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import { Laporan } from './pages/Laporan';
import { Masuk } from './pages/Masuk';
import { SetUp } from './pages/SetUp';
import { TambahTransaksi } from './pages/TambahTransaksi';
import { Transaksi } from './pages/Transaksi';

function Terlindungi() {
  const { session, siap } = useAuth();
  if (!siap) return <Memuat teks="Menyiapkan..." />;
  if (!session) return <Navigate to="/masuk" replace />;
  return <AppShell />;
}

function HanyaTamu() {
  const { session, siap } = useAuth();
  if (!siap) return <Memuat teks="Menyiapkan..." />;
  if (session) return <Navigate to="/" replace />;
  return <Masuk />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/masuk" element={<HanyaTamu />} />
        <Route element={<Terlindungi />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transaksi" element={<Transaksi />} />
          <Route path="/transaksi/baru" element={<TambahTransaksi />} />
          <Route path="/transaksi/:id/ubah" element={<TambahTransaksi />} />
          <Route path="/laporan" element={<Laporan />} />
          <Route path="/setup" element={<SetUp />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
