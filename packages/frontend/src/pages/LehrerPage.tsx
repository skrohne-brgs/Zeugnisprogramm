import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateUserSchema, CreateUserInput, Lehrer, Klasse, Fach, Schuljahr } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Trash2, Link } from 'lucide-react';

interface LerngruppeForm {
  klasseId: string;
  fachId: string;
}

export function LehrerPage() {
  const [open, setOpen] = useState(false);
  const [lerngruppeOpen, setLerngruppeOpen] = useState(false);
  const [selectedLehrer, setSelectedLehrer] = useState<Lehrer | null>(null);
  const [lerngruppeForm, setLerngruppeForm] = useState<LerngruppeForm>({ klasseId: '', fachId: '' });
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ data: Lehrer[] }>({
    queryKey: ['lehrer'],
    queryFn: () => api.get('/lehrer').then((r) => r.data),
  });

  const { data: schuljahreData } = useQuery<{ data: Schuljahr[] }>({
    queryKey: ['schuljahre'],
    queryFn: () => api.get('/schuljahre').then((r) => r.data),
  });

  const activeSchuljahr = schuljahreData?.data?.find((sj) => sj.isAktiv);

  const { data: klassenData } = useQuery<{ data: Klasse[] }>({
    queryKey: ['klassen', activeSchuljahr?.id],
    queryFn: () => api.get('/klassen', { params: activeSchuljahr ? { schuljahrId: activeSchuljahr.id } : {} }).then((r) => r.data),
    enabled: !!activeSchuljahr,
  });

  const { data: faecherData } = useQuery<{ data: Fach[] }>({
    queryKey: ['faecher'],
    queryFn: () => api.get('/faecher').then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateUserInput>({
    resolver: zodResolver(CreateUserSchema),
    defaultValues: { role: 'LEHRER' },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateUserInput) => api.post('/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lehrer'] });
      setOpen(false);
      reset();
      toast({ title: 'Lehrer/in erstellt' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const lerngruppeAssignMutation = useMutation({
    mutationFn: ({ lehrerId, data }: { lehrerId: string; data: LerngruppeForm }) =>
      api.post(`/lehrer/${lehrerId}/lerngruppen`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lehrer'] });
      setLerngruppeOpen(false);
      toast({ title: 'Lerngruppe zugewiesen' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/lehrer/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lehrer'] });
      toast({ title: 'Lehrer/in gelöscht' });
    },
  });

  const lehrer = data?.data || [];
  const klassen = klassenData?.data || [];
  const faecher = faecherData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lehrkräfte</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Lehrkraft anlegen
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Kürzel</TableHead>
                <TableHead>E-Mail</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Lade Lehrkräfte...</TableCell></TableRow>
              ) : lehrer.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Keine Lehrkräfte vorhanden</TableCell></TableRow>
              ) : (
                lehrer.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">
                      {l.user.nachname}, {l.user.vorname}
                    </TableCell>
                    <TableCell><Badge variant="outline">{l.kuerzel}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{l.user.email}</TableCell>
                    <TableCell>
                      <Badge variant={(l.user as { isActive?: boolean }).isActive !== false ? 'default' : 'destructive'} className="text-xs">
                        {(l.user as { isActive?: boolean }).isActive !== false ? 'Aktiv' : 'Inaktiv'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setSelectedLehrer(l);
                            setLerngruppeOpen(true);
                          }}
                        >
                          <Link className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(l.id)}>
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

      {/* Create Lehrer Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Neue Lehrkraft anlegen</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={handleSubmit((d) => createMutation.mutate({ ...d, role: 'LEHRER' }))}
            className="space-y-4"
          >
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
              <Label>E-Mail</Label>
              <Input type="email" {...register('email')} />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Kürzel</Label>
                <Input {...register('kuerzel')} placeholder="MÜL" />
              </div>
              <div className="space-y-2">
                <Label>Passwort</Label>
                <Input type="password" {...register('password')} />
                {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
              </div>
            </div>
            <input type="hidden" {...register('role')} value="LEHRER" />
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

      {/* Assign Lerngruppe Dialog */}
      <Dialog open={lerngruppeOpen} onOpenChange={setLerngruppeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Lerngruppe zuweisen: {selectedLehrer?.user.vorname} {selectedLehrer?.user.nachname}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Klasse</Label>
              <Select onValueChange={(v) => setLerngruppeForm((f) => ({ ...f, klasseId: v }))}>
                <SelectTrigger><SelectValue placeholder="Klasse wählen" /></SelectTrigger>
                <SelectContent>
                  {klassen.map((k) => (
                    <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Fach</Label>
              <Select onValueChange={(v) => setLerngruppeForm((f) => ({ ...f, fachId: v }))}>
                <SelectTrigger><SelectValue placeholder="Fach wählen" /></SelectTrigger>
                <SelectContent>
                  {faecher.map((f) => (
                    <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLerngruppeOpen(false)}>Abbrechen</Button>
            <Button
              onClick={() => {
                if (!selectedLehrer || !lerngruppeForm.klasseId || !lerngruppeForm.fachId) {
                  toast({ title: 'Fehler', description: 'Klasse und Fach wählen', variant: 'destructive' });
                  return;
                }
                lerngruppeAssignMutation.mutate({ lehrerId: selectedLehrer.id, data: lerngruppeForm });
              }}
              disabled={lerngruppeAssignMutation.isPending}
            >
              {lerngruppeAssignMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Zuweisen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
