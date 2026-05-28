import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { NotenEintrag, NotenEintragInput, AVSVKonfiguration, Textbaustein } from '@zeugnisprogramm/shared';
import { Button } from '@/components/ui/button';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { gradeColor, cn } from '@/lib/utils';
import { GradeEntryModal } from '@/components/GradeEntryModal';
import { toast } from '@/hooks/use-toast';
import { getSocket } from '@/lib/socket';
import { useAuth } from '@/context/AuthContext';

interface KlasseNotenData {
  klasse: {
    id: string;
    name: string;
    jahrgang: number;
    schuljahrId: string;
    schuljahr: { id: string; bezeichnung: string };
  };
  schueler: Array<{ id: string; vorname: string; nachname: string }>;
  lerngruppen: Array<{
    id: string;
    fach: { id: string; name: string; kuerzel: string };
    lehrer: { id: string; kuerzel: string };
  }>;
  notenMap: Record<string, Record<string, NotenEintrag>>;
}

interface GradeCellProps {
  note?: NotenEintrag | null;
  onClick: () => void;
  isStale?: boolean;
}

function GradeCell({ note, onClick, isStale }: GradeCellProps) {
  const hj1 = note?.noteHJ1;
  const jahres = note?.noteJahres;

  return (
    <td
      className={cn(
        'p-1 border border-border cursor-pointer hover:bg-accent transition-colors min-w-[56px] text-center relative',
        isStale && 'ring-2 ring-orange-400 ring-inset'
      )}
      onClick={onClick}
    >
      {isStale && (
        <span className="absolute top-0.5 right-0.5">
          <AlertCircle className="h-3 w-3 text-orange-500" />
        </span>
      )}
      {hj1 || jahres ? (
        <div className="flex flex-col items-center gap-0.5">
          {hj1 && (
            <span className={cn('text-xs font-bold px-1 py-0.5 rounded border', gradeColor(hj1))}>
              {hj1}
            </span>
          )}
          {jahres && (
            <span className={cn('text-xs font-bold px-1 py-0.5 rounded border', gradeColor(jahres))}>
              {jahres}
            </span>
          )}
        </div>
      ) : (
        <span className="text-muted-foreground text-xs">–</span>
      )}
      {(note?.avHJ1 || note?.svHJ1) && (
        <div className="flex gap-0.5 justify-center mt-0.5">
          {note.avHJ1 && <span className="text-[9px] bg-blue-100 px-0.5 rounded">AV:{note.avHJ1}</span>}
          {note.svHJ1 && <span className="text-[9px] bg-purple-100 px-0.5 rounded">SV:{note.svHJ1}</span>}
        </div>
      )}
    </td>
  );
}

export function NotenKlassePage() {
  const { klasseId } = useParams<{ klasseId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [selectedCell, setSelectedCell] = useState<{
    schuelerId: string;
    fachId: string;
    schuelerName: string;
    fachName: string;
  } | null>(null);
  const [staleEntries, setStaleEntries] = useState<Set<string>>(new Set());

  const { data, isLoading } = useQuery<{ data: KlasseNotenData }>({
    queryKey: ['noten-klasse', klasseId],
    queryFn: () => api.get(`/noten/klasse/${klasseId}`).then((r) => r.data),
    enabled: !!klasseId,
  });

  const { data: avsvData } = useQuery<{ data: AVSVKonfiguration[] }>({
    queryKey: ['avsv-konfig'],
    queryFn: () => api.get('/avsv-konfig').then((r) => r.data),
  });

  const { data: textbausteineData } = useQuery<{ data: Textbaustein[] }>({
    queryKey: ['textbausteine'],
    queryFn: () => api.get('/textbausteine').then((r) => r.data),
  });

  // Socket.io for conflict detection
  useEffect(() => {
    if (!klasseId) return;
    const socket = getSocket();
    socket.emit('join:klasse', klasseId);

    socket.on('grade:updated', (payload: { schuelerId: string; fachId: string; updatedBy: string }) => {
      if (payload.updatedBy !== user?.id) {
        const key = `${payload.schuelerId}:${payload.fachId}`;
        setStaleEntries((prev) => new Set([...prev, key]));
        toast({
          title: 'Noten aktualisiert',
          description: 'Eine andere Person hat Noten geändert. Bitte aktualisieren Sie die Seite.',
        });
      }
    });

    return () => {
      socket.emit('leave:klasse', klasseId);
      socket.off('grade:updated');
    };
  }, [klasseId, user?.id]);

  const saveMutation = useMutation({
    mutationFn: ({
      schuelerId,
      fachId,
      schuljahrId,
      data,
    }: {
      schuelerId: string;
      fachId: string;
      schuljahrId: string;
      data: NotenEintragInput;
    }) => api.put(`/noten/${schuelerId}/${fachId}`, data, { params: { schuljahrId } }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['noten-klasse', klasseId] });
      const key = `${vars.schuelerId}:${vars.fachId}`;
      setStaleEntries((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
      setSelectedCell(null);
      toast({ title: 'Noten gespeichert' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Fehler';
      toast({ title: 'Fehler', description: msg, variant: 'destructive' });
    },
  });

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Lade Noten...</div>;
  }

  if (!data?.data) {
    return <div className="text-center py-8 text-muted-foreground">Klasse nicht gefunden</div>;
  }

  const { klasse, schueler, lerngruppen, notenMap } = data.data;
  const avsvKonfig = avsvData?.data || [];
  const textbausteine = textbausteineData?.data || [];

  const selectedNote = selectedCell
    ? notenMap[selectedCell.schuelerId]?.[selectedCell.fachId]
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Noten: Klasse {klasse.name}</h1>
          <p className="text-muted-foreground text-sm">
            {klasse.schuljahr.bezeichnung} | {schueler.length} Schüler/innen | {lerngruppen.length} Fächer
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => queryClient.invalidateQueries({ queryKey: ['noten-klasse', klasseId] })}
        >
          Aktualisieren
        </Button>
      </div>

      {staleEntries.size > 0 && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-md text-sm text-orange-800">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          Einige Noten wurden von einer anderen Person aktualisiert (
          <button className="underline font-medium" onClick={() => queryClient.invalidateQueries({ queryKey: ['noten-klasse', klasseId] })}>
            jetzt neu laden
          </button>
          )
        </div>
      )}

      {lerngruppen.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>Dieser Klasse sind noch keine Fächer/Lerngruppen zugewiesen.</p>
          <p className="text-sm mt-1">Bitte weisen Sie der Klasse Fächer und Lehrkräfte zu.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border rounded-lg">
          <table className="border-collapse w-full">
            <thead>
              <tr className="bg-muted">
                <th className="p-2 text-left text-sm font-semibold border border-border sticky left-0 bg-muted z-10 min-w-[160px]">
                  Schüler/in
                </th>
                {lerngruppen.map((lg) => (
                  <th
                    key={lg.id}
                    className="p-2 text-center text-xs font-semibold border border-border min-w-[64px]"
                    title={`${lg.fach.name} (${lg.lehrer.kuerzel})`}
                  >
                    <div>{lg.fach.kuerzel}</div>
                    <div className="font-normal text-muted-foreground">{lg.lehrer.kuerzel}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schueler.map((s, idx) => (
                <tr key={s.id} className={idx % 2 === 0 ? 'bg-background' : 'bg-muted/30'}>
                  <td className="p-2 text-sm font-medium border border-border sticky left-0 bg-inherit z-10">
                    {s.nachname}, {s.vorname}
                  </td>
                  {lerngruppen.map((lg) => {
                    const note = notenMap[s.id]?.[lg.fach.id];
                    const staleKey = `${s.id}:${lg.fach.id}`;
                    return (
                      <GradeCell
                        key={lg.id}
                        note={note}
                        isStale={staleEntries.has(staleKey)}
                        onClick={() =>
                          setSelectedCell({
                            schuelerId: s.id,
                            fachId: lg.fach.id,
                            schuelerName: `${s.nachname}, ${s.vorname}`,
                            fachName: lg.fach.name,
                          })
                        }
                      />
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Klicken Sie auf eine Zelle, um Noten einzutragen. Obere Zahl = HJ1, untere Zahl = Jahres.
      </p>

      {selectedCell && (
        <GradeEntryModal
          open={!!selectedCell}
          onClose={() => setSelectedCell(null)}
          onSave={(data) =>
            saveMutation.mutate({
              schuelerId: selectedCell.schuelerId,
              fachId: selectedCell.fachId,
              schuljahrId: klasse.schuljahrId,
              data,
            })
          }
          isSaving={saveMutation.isPending}
          schuelerName={selectedCell.schuelerName}
          fachName={selectedCell.fachName}
          existingNote={selectedNote}
          avsvKonfig={avsvKonfig}
          textbausteine={textbausteine}
        />
      )}
    </div>
  );
}
