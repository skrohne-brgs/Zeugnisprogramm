import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateFachSchema, CreateFachInput, Fach } from '@zeugnisprogramm/shared';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Trash2 } from 'lucide-react';

export function FaecherPage() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ data: Fach[] }>({
    queryKey: ['faecher'],
    queryFn: () => api.get('/faecher').then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateFachInput>({
    resolver: zodResolver(CreateFachSchema),
    defaultValues: { isPflichtfach: true, isKernfach: false, sortOrder: 0 },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateFachInput) => api.post('/faecher', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faecher'] });
      setOpen(false);
      reset();
      toast({ title: 'Fach erstellt' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/faecher/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faecher'] });
      toast({ title: 'Fach gelöscht' });
    },
  });

  const faecher = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Fächer</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Fach anlegen
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Kürzel</TableHead>
                <TableHead>Typ</TableHead>
                <TableHead>Jahrgang</TableHead>
                <TableHead>Reihenfolge</TableHead>
                <TableHead className="w-16">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Lade Fächer...</TableCell></TableRow>
              ) : faecher.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Keine Fächer vorhanden</TableCell></TableRow>
              ) : (
                faecher.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{f.name}</TableCell>
                    <TableCell><Badge variant="outline">{f.kuerzel}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {f.isKernfach && <Badge className="bg-blue-100 text-blue-800 text-xs">Kernfach</Badge>}
                        {f.isPflichtfach && <Badge variant="secondary" className="text-xs">Pflichtfach</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>
                      {f.jahrgangVon && f.jahrgangBis
                        ? `${f.jahrgangVon}–${f.jahrgangBis}`
                        : f.jahrgangVon
                        ? `ab ${f.jahrgangVon}`
                        : '-'}
                    </TableCell>
                    <TableCell>{f.sortOrder}</TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(f.id)}>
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
            <DialogTitle>Neues Fach anlegen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input {...register('name')} placeholder="Mathematik" />
                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Kürzel</Label>
                <Input {...register('kuerzel')} placeholder="Ma" />
                {errors.kuerzel && <p className="text-sm text-destructive">{errors.kuerzel.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Jahrgang von</Label>
                <Input type="number" {...register('jahrgangVon', { valueAsNumber: true })} min={5} max={13} placeholder="5" />
              </div>
              <div className="space-y-2">
                <Label>Jahrgang bis</Label>
                <Input type="number" {...register('jahrgangBis', { valueAsNumber: true })} min={5} max={13} placeholder="13" />
              </div>
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" {...register('isPflichtfach')} className="rounded" />
                Pflichtfach
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" {...register('isKernfach')} className="rounded" />
                Kernfach
              </label>
            </div>
            <div className="space-y-2">
              <Label>Sortierreihenfolge</Label>
              <Input type="number" {...register('sortOrder', { valueAsNumber: true })} />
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
