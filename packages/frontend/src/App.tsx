import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Layout } from '@/components/Layout';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { SchuljahreePage } from '@/pages/SchuljahreePage';
import { KlassenPage } from '@/pages/KlassenPage';
import { KlasseDetailPage } from '@/pages/KlasseDetailPage';
import { FaecherPage } from '@/pages/FaecherPage';
import { LehrerPage } from '@/pages/LehrerPage';
import { SchuelerPage } from '@/pages/SchuelerPage';
import { NotenPage } from '@/pages/NotenPage';
import { NotenKlassePage } from '@/pages/NotenKlassePage';
import { AGsPage } from '@/pages/AGsPage';
import { AVSVEinstellungenPage } from '@/pages/AVSVEinstellungenPage';
import { TextbausteineePage } from '@/pages/TextbausteineePage';
import { ImportExportPage } from '@/pages/ImportExportPage';
import { Loader2 } from 'lucide-react';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, isLoading, isAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/schuljahre" element={<ProtectedRoute adminOnly><SchuljahreePage /></ProtectedRoute>} />
                <Route path="/klassen" element={<ProtectedRoute adminOnly><KlassenPage /></ProtectedRoute>} />
                <Route path="/klassen/:id" element={<KlasseDetailPage />} />
                <Route path="/faecher" element={<ProtectedRoute adminOnly><FaecherPage /></ProtectedRoute>} />
                <Route path="/lehrer" element={<ProtectedRoute adminOnly><LehrerPage /></ProtectedRoute>} />
                <Route path="/schueler" element={<ProtectedRoute adminOnly><SchuelerPage /></ProtectedRoute>} />
                <Route path="/noten" element={<NotenPage />} />
                <Route path="/noten/klasse/:klasseId" element={<NotenKlassePage />} />
                <Route path="/ags" element={<AGsPage />} />
                <Route path="/einstellungen/avsv" element={<ProtectedRoute adminOnly><AVSVEinstellungenPage /></ProtectedRoute>} />
                <Route path="/textbausteine" element={<TextbausteineePage />} />
                <Route path="/import-export" element={<ProtectedRoute adminOnly><ImportExportPage /></ProtectedRoute>} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default AppRoutes;
