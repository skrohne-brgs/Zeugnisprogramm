import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateTextbausteinSchema, CreateTextbausteinInput, Textbaustein } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Trash2 } from 'lucide-react';

const KATEGORIEN = ['Bemerkungen', 'Sozialverhalten', 'Arbeitsverhalten', 'Versetzung', 'Sonstiges'];

export function TextbausteineePage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ data: Textbaustein[] }>({
    queryKey: ['textbausteine'],
    queryFn: () => api.get('/textbausteine').then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateTextbausteinInput>({
    resolver: zodResolver(CreateTextbausteinSchema),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateTextbausteinInput) => api.post('/textbausteine', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['textbausteine'] });
      setOpen(false);
      reset();
      toast({ title: 'Textbaustein erstellt' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/textbausteine/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['textbausteine'] });
      toast({ title: 'Textbaustein gelöscht' });
    },
  });

  const bausteine = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Textbausteine</h1>
          <p className="text-muted-foreground text-sm">
            Platzhalter: {'{Vorname}'}, {'{Nachname}'}, {'{Klasse}'}
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Textbaustein anlegen
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Kategorie</TableHead>
                <TableHead>Text</TableHead>
                <TableHead className="w-16">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Lade Textbausteine...</TableCell></TableRow>
              ) : bausteine.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Keine Textbausteine vorhanden</TableCell></TableRow>
              ) : (
                bausteine.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.titel}</TableCell>
                    <TableCell><Badge variant="secondary">{b.kategorie}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-sm truncate">{b.text}</TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(b.id)}>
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Neuen Textbaustein anlegen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="space-y-2">
              <Label>Titel</Label>
              <Input {...register('titel')} placeholder="Aktive Mitarbeit" />
              {errors.titel && <p className="text-sm text-destructive">{errors.titel.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Kategorie</Label>
              <Input {...register('kategorie')} list="kategorien" placeholder="Bemerkungen" />
              <datalist id="kategorien">
                {KATEGORIEN.map((k) => <option key={k} value={k} />)}
              </datalist>
              {errors.kategorie && <p className="text-sm text-destructive">{errors.kategorie.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Text</Label>
              <Textarea
                {...register('text')}
                rows={4}
                placeholder="{Vorname} beteiligt sich aktiv am Unterricht."
              />
              {errors.text && <p className="text-sm text-destructive">{errors.text.message}</p>}
              <p className="text-xs text-muted-foreground">
                Platzhalter: {'{Vorname}'}, {'{Nachname}'}, {'{Klasse}'}
              </p>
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
