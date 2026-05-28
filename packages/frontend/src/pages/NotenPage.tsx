import { useState } from 'react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Klasse, Schuljahr } from '@zeugnisprogramm/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ClipboardList } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function NotenPage() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [selectedSchuljahr, setSelectedSchuljahr] = useState<string>('');

  const { data: schuljahreData } = useQuery<{ data: Schuljahr[] }>({
    queryKey: ['schuljahre'],
    queryFn: () => api.get('/schuljahre').then((r) => r.data),
  });

  // Set active schuljahr when data loads
  React.useEffect(() => {
    if (schuljahreData && !selectedSchuljahr) {
      const active = schuljahreData.data.find((sj) => sj.isAktiv);
      if (active) setSelectedSchuljahr(active.id);
    }
  }, [schuljahreData, selectedSchuljahr]);

  const schuljahre = schuljahreData?.data || [];

  const { data: klassenData, isLoading } = useQuery<{ data: Klasse[] }>({
    queryKey: ['klassen', selectedSchuljahr],
    queryFn: () =>
      api.get('/klassen', { params: selectedSchuljahr ? { schuljahrId: selectedSchuljahr } : {} }).then((r) => r.data),
    enabled: !!selectedSchuljahr,
  });

  const klassen = klassenData?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Notenerfassung</h1>
        <p className="text-muted-foreground">Wählen Sie eine Klasse, um die Noten einzutragen</p>
      </div>

      {isAdmin && (
        <Select value={selectedSchuljahr} onValueChange={setSelectedSchuljahr}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Schuljahr wählen" />
          </SelectTrigger>
          <SelectContent>
            {schuljahre.map((sj) => (
              <SelectItem key={sj.id} value={sj.id}>
                {sj.bezeichnung} {sj.isAktiv && '(Aktiv)'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {isLoading ? (
        <p className="text-muted-foreground">Lade Klassen...</p>
      ) : klassen.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Keine Klassen für dieses Schuljahr gefunden
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {klassen.map((k) => (
            <Card key={k.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate(`/noten/klasse/${k.id}`)}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Klasse {k.name}</span>
                  <ClipboardList className="h-5 w-5 text-muted-foreground" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Jahrgang {k.jahrgang} | {(k._count?.schueler ?? 0)} Schüler/innen
                </p>
                {k.klassenlehrer && (
                  <p className="text-sm text-muted-foreground mt-1">
                    KL: {k.klassenlehrer.user.vorname} {k.klassenlehrer.user.nachname}
                  </p>
                )}
                <Button variant="outline" size="sm" className="mt-3 w-full">
                  Noten eintragen
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
