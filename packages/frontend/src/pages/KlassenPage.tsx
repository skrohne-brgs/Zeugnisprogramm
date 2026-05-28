import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateKlasseSchema, CreateKlasseInput, Klasse, Schuljahr, Lehrer } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Trash2, Eye } from 'lucide-react';

export function KlassenPage() {
  const [open, setOpen] = useState(false);
  const [selectedSchuljahr, setSelectedSchuljahr] = useState<string>('all');
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: schuljahreData } = useQuery<{ data: Schuljahr[] }>({
    queryKey: ['schuljahre'],
    queryFn: () => api.get('/schuljahre').then((r) => r.data),
  });

  const { data: lehrerData } = useQuery<{ data: Lehrer[] }>({
    queryKey: ['lehrer'],
    queryFn: () => api.get('/lehrer').then((r) => r.data),
  });

  const { data, isLoading } = useQuery<{ data: Klasse[] }>({
    queryKey: ['klassen', selectedSchuljahr],
    queryFn: () => api.get('/klassen', { params: selectedSchuljahr !== 'all' ? { schuljahrId: selectedSchuljahr } : {} }).then((r) => r.data),
  });

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<CreateKlasseInput>({
    resolver: zodResolver(CreateKlasseSchema),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateKlasseInput) => api.post('/klassen', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['klassen'] });
      setOpen(false);
      reset();
      toast({ title: 'Klasse erstellt' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/klassen/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['klassen'] });
      toast({ title: 'Klasse gelöscht' });
    },
  });

  const klassen = data?.data || [];
  const schuljahre = schuljahreData?.data || [];
  const lehrer = lehrerData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Klassen</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Klasse anlegen
        </Button>
      </div>

      <div className="flex gap-4">
        <Select value={selectedSchuljahr} onValueChange={setSelectedSchuljahr}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Schuljahr filtern" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle Schuljahre</SelectItem>
            {schuljahre.map((sj) => (
              <SelectItem key={sj.id} value={sj.id}>{sj.bezeichnung}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Klasse</TableHead>
                <TableHead>Jahrgang</TableHead>
                <TableHead>Schuljahr</TableHead>
                <TableHead>Klassenlehrer/in</TableHead>
                <TableHead>Schüler</TableHead>
                <TableHead className="w-24">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Lade Klassen...</TableCell></TableRow>
              ) : klassen.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Keine Klassen vorhanden</TableCell></TableRow>
              ) : (
                klassen.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="font-medium">{k.name}</TableCell>
                    <TableCell>{k.jahrgang}</TableCell>
                    <TableCell>{k.schuljahr?.bezeichnung}</TableCell>
                    <TableCell>
                      {k.klassenlehrer
                        ? `${k.klassenlehrer.user.vorname} ${k.klassenlehrer.user.nachname} (${k.klassenlehrer.kuerzel})`
                        : '-'}
                    </TableCell>
                    <TableCell>{k._count?.schueler ?? 0}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" onClick={() => navigate(`/klassen/${k.id}`)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(k.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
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
            <DialogTitle>Neue Klasse anlegen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="space-y-2">
              <Label>Klassenname (z.B. 7a)</Label>
              <Input {...register('name')} placeholder="7a" />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Jahrgang</Label>
              <Input type="number" {...register('jahrgang', { valueAsNumber: true })} min={5} max={13} />
              {errors.jahrgang && <p className="text-sm text-destructive">{errors.jahrgang.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Schuljahr</Label>
              <Select onValueChange={(v) => setValue('schuljahrId', v)}>
                <SelectTrigger><SelectValue placeholder="Schuljahr wählen" /></SelectTrigger>
                <SelectContent>
                  {schuljahre.map((sj) => (
                    <SelectItem key={sj.id} value={sj.id}>{sj.bezeichnung}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.schuljahrId && <p className="text-sm text-destructive">{errors.schuljahrId.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Klassenlehrer/in (optional)</Label>
              <Select onValueChange={(v) => setValue('klassenlehrerId', v === 'none' ? undefined : v)}>
                <SelectTrigger><SelectValue placeholder="Klassenlehrer/in wählen" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Keine Zuweisung</SelectItem>
                  {lehrer.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.user.vorname} {l.user.nachname} ({l.kuerzel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
