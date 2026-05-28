import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AVSVKonfiguration, AVSVBuchstabe, AVSVBereich } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Save, Loader2 } from 'lucide-react';

type EditState = Record<string, string>;

export function AVSVEinstellungenPage() {
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<EditState>({});

  const { data, isLoading } = useQuery<{ data: AVSVKonfiguration[] }>({
    queryKey: ['avsv-konfig'],
    queryFn: () => api.get('/avsv-konfig').then((r) => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, beschreibung }: { id: string; beschreibung: string }) =>
      api.put(`/avsv-konfig/${id}`, { beschreibung }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avsv-konfig'] });
      toast({ title: 'Einstellungen gespeichert' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const seedMutation = useMutation({
    mutationFn: async () => {
      const defaultLabels = [
        { buchstabe: 'A', beschreibung: 'sehr gut ausgeprägt' },
        { buchstabe: 'B', beschreibung: 'gut ausgeprägt' },
        { buchstabe: 'C', beschreibung: 'überwiegend ausgeprägt' },
        { buchstabe: 'D', beschreibung: 'eingeschränkt ausgeprägt' },
        { buchstabe: 'E', beschreibung: 'nicht ausgeprägt' },
      ];
      for (const bereich of ['AV', 'SV'] as AVSVBereich[]) {
        for (const label of defaultLabels) {
          await api.post('/avsv-konfig', {
            buchstabe: label.buchstabe as AVSVBuchstabe,
            bereich,
            beschreibung: label.beschreibung,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avsv-konfig'] });
      toast({ title: 'Standardwerte erstellt' });
    },
  });

  const konfig = data?.data || [];
  const avKonfig = konfig.filter((k) => k.bereich === 'AV').sort((a, b) => a.buchstabe.localeCompare(b.buchstabe));
  const svKonfig = konfig.filter((k) => k.bereich === 'SV').sort((a, b) => a.buchstabe.localeCompare(b.buchstabe));

  const handleSave = (item: AVSVKonfiguration) => {
    const newValue = edits[item.id];
    if (newValue !== undefined && newValue !== item.beschreibung) {
      updateMutation.mutate({ id: item.id, beschreibung: newValue });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">AV/SV Einstellungen</h1>
          <p className="text-muted-foreground">Konfigurieren Sie die Beschreibungen für Arbeits- und Sozialverhalten</p>
        </div>
        {konfig.length === 0 && (
          <Button variant="outline" onClick={() => seedMutation.mutate()} disabled={seedMutation.isPending}>
            {seedMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Standardwerte anlegen
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BereichCard
          title="Arbeitsverhalten (AV)"
          konfig={avKonfig}
          isLoading={isLoading}
          edits={edits}
          setEdits={setEdits}
          onSave={handleSave}
          isSaving={updateMutation.isPending}
        />
        <BereichCard
          title="Sozialverhalten (SV)"
          konfig={svKonfig}
          isLoading={isLoading}
          edits={edits}
          setEdits={setEdits}
          onSave={handleSave}
          isSaving={updateMutation.isPending}
        />
      </div>
    </div>
  );
}

function BereichCard({
  title,
  konfig,
  isLoading,
  edits,
  setEdits,
  onSave,
  isSaving,
}: {
  title: string;
  konfig: AVSVKonfiguration[];
  isLoading: boolean;
  edits: EditState;
  setEdits: (fn: (prev: EditState) => EditState) => void;
  onSave: (item: AVSVKonfiguration) => void;
  isSaving: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Lade...</p>
        ) : konfig.length === 0 ? (
          <p className="text-muted-foreground text-sm">Keine Konfiguration vorhanden. Standardwerte anlegen.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Buchstabe</TableHead>
                <TableHead>Beschreibung</TableHead>
                <TableHead className="w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {konfig.map((item) => {
                const editValue = edits[item.id] ?? item.beschreibung;
                const isDirty = editValue !== item.beschreibung;
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Badge variant="outline" className="font-bold">{item.buchstabe}</Badge>
                    </TableCell>
                    <TableCell>
                      <Input
                        value={editValue}
                        onChange={(e) =>
                          setEdits((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className={isDirty ? 'border-orange-300' : ''}
                      />
                    </TableCell>
                    <TableCell>
                      {isDirty && (
                        <Button size="icon" variant="ghost" onClick={() => onSave(item)} disabled={isSaving}>
                          <Save className="h-4 w-4 text-primary" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
