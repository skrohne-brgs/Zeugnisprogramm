import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateAGSchema, CreateAGInput, AG, Lehrer, Schuljahr } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function AGsPage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();

  const { data: schuljahreData } = useQuery<{ data: Schuljahr[] }>({
    queryKey: ['schuljahre'],
    queryFn: () => api.get('/schuljahre').then((r) => r.data),
  });

  const { data: lehrerData } = useQuery<{ data: Lehrer[] }>({
    queryKey: ['lehrer'],
    queryFn: () => api.get('/lehrer').then((r) => r.data),
  });

  const { data, isLoading } = useQuery<{ data: AG[] }>({
    queryKey: ['ags'],
    queryFn: () => api.get('/ags').then((r) => r.data),
  });

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<CreateAGInput>({
    resolver: zodResolver(CreateAGSchema),
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateAGInput) => api.post('/ags', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ags'] });
      setOpen(false);
      reset();
      toast({ title: 'AG erstellt' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/ags/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ags'] });
      toast({ title: 'AG gelöscht' });
    },
  });

  const ags = data?.data || [];
  const lehrer = lehrerData?.data || [];
  const schuljahre = schuljahreData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Arbeitsgemeinschaften (AGs)</h1>
        {isAdmin && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> AG anlegen
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Leitung</TableHead>
                <TableHead>Schuljahr</TableHead>
                <TableHead>Mitglieder</TableHead>
                <TableHead>Beschreibung</TableHead>
                {isAdmin && <TableHead className="w-16">Aktionen</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={isAdmin ? 6 : 5} className="text-center py-8 text-muted-foreground">Lade AGs...</TableCell></TableRow>
              ) : ags.length === 0 ? (
                <TableRow><TableCell colSpan={isAdmin ? 6 : 5} className="text-center py-8 text-muted-foreground">Keine AGs vorhanden</TableCell></TableRow>
              ) : (
                ags.map((ag) => (
                  <TableRow key={ag.id}>
                    <TableCell className="font-medium">{ag.name}</TableCell>
                    <TableCell>
                      {ag.leiter
                        ? `${ag.leiter.user.vorname} ${ag.leiter.user.nachname} (${ag.leiter.kuerzel})`
                        : '-'}
                    </TableCell>
                    <TableCell>-</TableCell>
                    <TableCell>{ag._count?.schueler ?? 0}</TableCell>
                    <TableCell className="text-muted-foreground text-sm truncate max-w-xs">
                      {ag.beschreibung || '-'}
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(ag.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    )}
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
            <DialogTitle>Neue AG anlegen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...register('name')} placeholder="Theater-AG" />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Beschreibung (optional)</Label>
              <Textarea {...register('beschreibung')} />
            </div>
            <div className="space-y-2">
              <Label>Leitung</Label>
              <Select onValueChange={(v) => setValue('leiterId', v)}>
                <SelectTrigger><SelectValue placeholder="Leitung wählen" /></SelectTrigger>
                <SelectContent>
                  {lehrer.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.user.vorname} {l.user.nachname} ({l.kuerzel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.leiterId && <p className="text-sm text-destructive">{errors.leiterId.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Schuljahr (optional)</Label>
              <Select onValueChange={(v) => setValue('schuljahrId', v === 'none' ? undefined : v)}>
                <SelectTrigger><SelectValue placeholder="Schuljahr wählen" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Kein Schuljahr</SelectItem>
                  {schuljahre.map((sj) => (
                    <SelectItem key={sj.id} value={sj.id}>{sj.bezeichnung}</SelectItem>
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
