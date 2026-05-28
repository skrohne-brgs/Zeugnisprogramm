import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateSchuelerSchema, CreateSchuelerInput, Schueler, Klasse, Schuljahr } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export function SchuelerPage() {
  const [open, setOpen] = useState(false);
  const [selectedKlasse, setSelectedKlasse] = useState<string>('all');
  const queryClient = useQueryClient();

  const { data: schuljahreData } = useQuery<{ data: Schuljahr[] }>({
    queryKey: ['schuljahre'],
    queryFn: () => api.get('/schuljahre').then((r) => r.data),
  });
  const activeSchuljahr = schuljahreData?.data?.find((sj) => sj.isAktiv);

  const { data: klassenData } = useQuery<{ data: Klasse[] }>({
    queryKey: ['klassen', activeSchuljahr?.id],
    queryFn: () => api.get('/klassen', { params: activeSchuljahr ? { schuljahrId: activeSchuljahr.id } : {} }).then((r) => r.data),
  });

  const { data, isLoading } = useQuery<{ data: Schueler[] }>({
    queryKey: ['schueler', selectedKlasse],
    queryFn: () =>
      api.get('/schueler', { params: selectedKlasse !== 'all' ? { klasseId: selectedKlasse } : {} }).then((r) => r.data),
  });

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<CreateSchuelerInput>({
    resolver: zodResolver(CreateSchuelerSchema),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateSchuelerInput) => api.post('/schueler', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schueler'] });
      setOpen(false);
      reset();
      toast({ title: 'Schüler/in erstellt' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/schueler/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schueler'] });
      toast({ title: 'Schüler/in gelöscht' });
    },
  });

  const schueler = data?.data || [];
  const klassen = klassenData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Schülerinnen & Schüler</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Schüler/in anlegen
        </Button>
      </div>

      <Select value={selectedKlasse} onValueChange={setSelectedKlasse}>
        <SelectTrigger className="w-48">
          <SelectValue placeholder="Klasse filtern" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Alle Klassen</SelectItem>
          {klassen.map((k) => (
            <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Klasse</TableHead>
                <TableHead>Geburtsdatum</TableHead>
                <TableHead>Geschlecht</TableHead>
                <TableHead className="w-16">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Lade Schüler...</TableCell></TableRow>
              ) : schueler.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Keine Schüler vorhanden</TableCell></TableRow>
              ) : (
                schueler.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.nachname}, {s.vorname}</TableCell>
                    <TableCell>{s.klasse?.name}</TableCell>
                    <TableCell>{formatDate(s.geburtsdatum)}</TableCell>
                    <TableCell>{s.geschlecht || '-'}</TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(s.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Neue/r Schüler/in anlegen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vorname</Label>
                <Input {...register('vorname')} />
                {errors.vorname && <p className="text-sm text-destructive">{errors.vorname.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Nachname</Label>
                <Input {...register('nachname')} />
                {errors.nachname && <p className="text-sm text-destructive">{errors.nachname.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Klasse</Label>
              <Select onValueChange={(v) => setValue('klasseId', v)}>
                <SelectTrigger><SelectValue placeholder="Klasse wählen" /></SelectTrigger>
                <SelectContent>
                  {klassen.map((k) => (
                    <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.klasseId && <p className="text-sm text-destructive">{errors.klasseId.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Geburtsdatum (optional)</Label>
                <Input type="date" {...register('geburtsdatum')} />
              </div>
              <div className="space-y-2">
                <Label>Geschlecht (optional)</Label>
                <Select onValueChange={(v) => setValue('geschlecht', v as 'm' | 'w' | 'd')}>
                  <SelectTrigger><SelectValue placeholder="Wählen" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="m">männlich</SelectItem>
                    <SelectItem value="w">weiblich</SelectItem>
                    <SelectItem value="d">divers</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Abbrechen</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Erstellen
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
