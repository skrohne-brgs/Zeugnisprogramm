import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ClipboardList, Users } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface KlasseDetail {
  id: string;
  name: string;
  jahrgang: number;
  schuljahr: { id: string; bezeichnung: string };
  klassenlehrer?: { id: string; kuerzel: string; user: { vorname: string; nachname: string } };
  schueler: Array<{ id: string; vorname: string; nachname: string; geburtsdatum?: string; geschlecht?: string }>;
  lerngruppen: Array<{
    id: string;
    fach: { id: string; name: string; kuerzel: string };
    lehrer: { id: string; kuerzel: string; user: { vorname: string; nachname: string } };
  }>;
}

export function KlasseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery<{ data: KlasseDetail }>({
    queryKey: ['klasse', id],
    queryFn: () => api.get(`/klassen/${id}`).then((r) => r.data),
    enabled: !!id,
  });

  const klasse = data?.data;

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Lade Klasse...</div>;
  }

  if (!klasse) {
    return <div className="text-center py-8 text-muted-foreground">Klasse nicht gefunden</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Klasse {klasse.name}</h1>
          <p className="text-muted-foreground">
            Jahrgang {klasse.jahrgang} | {klasse.schuljahr.bezeichnung}
            {klasse.klassenlehrer &&
              ` | Klassenlehrer/in: ${klasse.klassenlehrer.user.vorname} ${klasse.klassenlehrer.user.nachname}`}
          </p>
        </div>
        <div className="ml-auto">
          <Button onClick={() => navigate(`/noten/klasse/${klasse.id}`)}>
            <ClipboardList className="mr-2 h-4 w-4" />
            Noten eintragen
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Schülerinnen & Schüler ({klasse.schueler.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {klasse.schueler.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Keine Schüler eingetragen</p>
                ) : (
                  klasse.schueler.map((s, i) => (
                    <div key={s.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                      <span className="text-sm text-muted-foreground w-6">{i + 1}.</span>
                      <div className="flex-1">
                        <span className="font-medium">{s.nachname}, {s.vorname}</span>
                        {s.geburtsdatum && (
                          <span className="text-sm text-muted-foreground ml-2">
                            * {formatDate(s.geburtsdatum)}
                          </span>
                        )}
                      </div>
                      {s.geschlecht && (
                        <Badge variant="outline" className="text-xs">{s.geschlecht}</Badge>
                      )}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Unterrichtsfächer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {klasse.lerngruppen.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Keine Fächer zugewiesen</p>
                ) : (
                  klasse.lerngruppen.map((lg) => (
                    <div key={lg.id} className="flex items-center justify-between py-1 border-b last:border-0">
                      <div>
                        <p className="font-medium text-sm">{lg.fach.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {lg.lehrer.user.vorname} {lg.lehrer.user.nachname} ({lg.lehrer.kuerzel})
                        </p>
                      </div>
                      <Badge variant="outline">{lg.fach.kuerzel}</Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
