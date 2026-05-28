import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateSchuljahSchema, CreateSchuljahInput, Schuljahr } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Plus, CheckCircle, Loader2, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export function SchuljahreePage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ data: Schuljahr[] }>({
    queryKey: ['schuljahre'],
    queryFn: () => api.get('/schuljahre').then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateSchuljahInput>({
    resolver: zodResolver(CreateSchuljahSchema),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateSchuljahInput) => api.post('/schuljahre', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schuljahre'] });
      setOpen(false);
      reset();
      toast({ title: 'Schuljahr erstellt' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const aktivierenMutation = useMutation({
    mutationFn: (id: string) => api.put(`/schuljahre/${id}/aktivieren`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schuljahre'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast({ title: 'Schuljahr aktiviert' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/schuljahre/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schuljahre'] });
      toast({ title: 'Schuljahr gelöscht' });
    },
  });

  const schuljahre = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Schuljahre</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Schuljahr anlegen
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bezeichnung</TableHead>
                <TableHead>Beginn</TableHead>
                <TableHead>Ende</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Lade Schuljahre...</TableCell></TableRow>
              ) : schuljahre.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Keine Schuljahre vorhanden</TableCell></TableRow>
              ) : (
                schuljahre.map((sj) => (
                  <TableRow key={sj.id}>
                    <TableCell className="font-medium">{sj.bezeichnung}</TableCell>
                    <TableCell>{formatDate(sj.startDatum)}</TableCell>
                    <TableCell>{formatDate(sj.endeDatum)}</TableCell>
                    <TableCell>
                      {sj.isAktiv ? (
                        <Badge className="bg-green-100 text-green-800 border-green-200">Aktiv</Badge>
                      ) : (
                        <Badge variant="outline">Inaktiv</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {!sj.isAktiv && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => aktivierenMutation.mutate(sj.id)}
                            disabled={aktivierenMutation.isPending}
                          >
                            <CheckCircle className="h-3.5 w-3.5 mr-1" /> Aktivieren
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteMutation.mutate(sj.id)}
                          disabled={sj.isAktiv}
                        >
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
            <DialogTitle>Neues Schuljahr anlegen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="space-y-2">
              <Label>Bezeichnung (z.B. 2024/2025)</Label>
              <Input {...register('bezeichnung')} placeholder="2024/2025" />
              {errors.bezeichnung && <p className="text-sm text-destructive">{errors.bezeichnung.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Startdatum</Label>
              <Input type="date" {...register('startDatum')} />
              {errors.startDatum && <p className="text-sm text-destructive">{errors.startDatum.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Endedatum</Label>
              <Input type="date" {...register('endeDatum')} />
              {errors.endeDatum && <p className="text-sm text-destructive">{errors.endeDatum.message}</p>}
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
