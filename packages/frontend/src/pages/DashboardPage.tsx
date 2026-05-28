import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { DashboardStats } from '@zeugnisprogramm/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, School, GraduationCap, TrendingUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery<{ data: DashboardStats }>({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard').then((r) => r.data),
  });

  const stats = data?.data;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Lade Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Willkommen, {user?.vorname} {user?.nachname}
          {stats?.activeSchuljahr && ` | Aktives Schuljahr: ${stats.activeSchuljahr.bezeichnung}`}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Klassen"
          value={stats?.totalKlassen ?? 0}
          icon={School}
          description="Im aktiven Schuljahr"
        />
        <StatCard
          title="Schülerinnen & Schüler"
          value={stats?.totalSchueler ?? 0}
          icon={GraduationCap}
          description="Gesamt eingetragen"
        />
        <StatCard
          title="Lehrkräfte"
          value={stats?.totalLehrer ?? 0}
          icon={Users}
          description="Im System registriert"
        />
        <StatCard
          title="Notenerfassung"
          value={`${stats?.gradeCompletion ?? 0}%`}
          icon={TrendingUp}
          description="HJ1-Noten eingetragen"
        />
      </div>

      {stats?.activeSchuljahr && (
        <Card>
          <CardHeader>
            <CardTitle>Aktives Schuljahr</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Bezeichnung</p>
                <p className="font-medium">{stats.activeSchuljahr.bezeichnung}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Beginn</p>
                <p className="font-medium">
                  {new Date(stats.activeSchuljahr.startDatum).toLocaleDateString('de-DE')}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Ende</p>
                <p className="font-medium">
                  {new Date(stats.activeSchuljahr.endeDatum).toLocaleDateString('de-DE')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}
