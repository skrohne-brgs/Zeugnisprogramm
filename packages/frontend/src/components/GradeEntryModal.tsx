import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { NotenEintragSchema, NotenEintragInput, AVSVKonfiguration, AVSVBuchstabe, NotenEintrag, Textbaustein } from '@zeugnisprogramm/shared';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GradeEntryModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: NotenEintragInput) => void;
  isSaving: boolean;
  schuelerName: string;
  fachName: string;
  existingNote?: NotenEintrag | null;
  avsvKonfig: AVSVKonfiguration[];
  textbausteine: Textbaustein[];
}

const NOTEN_OPTIONS = [
  { value: '1', label: '1 – sehr gut' },
  { value: '2', label: '2 – gut' },
  { value: '3', label: '3 – befriedigend' },
  { value: '4', label: '4 – ausreichend' },
  { value: '5', label: '5 – mangelhaft' },
  { value: '6', label: '6 – ungenügend' },
];

function NoteSelect({
  value,
  onChange,
  label,
}: {
  value: number | null | undefined;
  onChange: (v: number | null) => void;
  label: string;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Select
        value={value?.toString() || 'none'}
        onValueChange={(v) => onChange(v === 'none' ? null : parseInt(v, 10))}
      >
        <SelectTrigger className={cn('h-8 text-sm', value && value <= 2 ? 'border-green-300 bg-green-50' : value && value <= 4 ? 'border-yellow-300 bg-yellow-50' : value === 5 ? 'border-orange-300 bg-orange-50' : value === 6 ? 'border-red-300 bg-red-50' : '')}>
          <SelectValue placeholder="-" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">–</SelectItem>
          {NOTEN_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function AVSVSelect({
  value,
  onChange,
  label,
  konfig,
  bereich,
}: {
  value: AVSVBuchstabe | null | undefined;
  onChange: (v: AVSVBuchstabe | null) => void;
  label: string;
  konfig: AVSVKonfiguration[];
  bereich: 'AV' | 'SV';
}) {
  const filtered = konfig.filter((k) => k.bereich === bereich);
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Select
        value={value || 'none'}
        onValueChange={(v) => onChange(v === 'none' ? null : (v as AVSVBuchstabe))}
      >
        <SelectTrigger className="h-8 text-sm">
          <SelectValue placeholder="-" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">–</SelectItem>
          {filtered.map((k) => (
            <SelectItem key={k.buchstabe} value={k.buchstabe}>
              {k.buchstabe} – {k.beschreibung}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function GradeEntryModal({
  open,
  onClose,
  onSave,
  isSaving,
  schuelerName,
  fachName,
  existingNote,
  avsvKonfig,
  textbausteine,
}: GradeEntryModalProps) {
  const { control, handleSubmit, reset, setValue, watch } = useForm<NotenEintragInput>({
    resolver: zodResolver(NotenEintragSchema),
    defaultValues: {
      noteHerbst: null,
      noteHJ1: null,
      noteOstern: null,
      noteJahres: null,
      avHerbst: null,
      avHJ1: null,
      avOstern: null,
      avJahres: null,
      svHerbst: null,
      svHJ1: null,
      svOstern: null,
      svJahres: null,
      bemerkungen: '',
    },
  });

  const bemerkungen = watch('bemerkungen');

  useEffect(() => {
    if (existingNote) {
      reset({
        noteHerbst: existingNote.noteHerbst ?? null,
        noteHJ1: existingNote.noteHJ1 ?? null,
        noteOstern: existingNote.noteOstern ?? null,
        noteJahres: existingNote.noteJahres ?? null,
        avHerbst: existingNote.avHerbst ?? null,
        avHJ1: existingNote.avHJ1 ?? null,
        avOstern: existingNote.avOstern ?? null,
        avJahres: existingNote.avJahres ?? null,
        svHerbst: existingNote.svHerbst ?? null,
        svHJ1: existingNote.svHJ1 ?? null,
        svOstern: existingNote.svOstern ?? null,
        svJahres: existingNote.svJahres ?? null,
        bemerkungen: existingNote.bemerkungen ?? '',
      });
    } else {
      reset({
        noteHerbst: null, noteHJ1: null, noteOstern: null, noteJahres: null,
        avHerbst: null, avHJ1: null, avOstern: null, avJahres: null,
        svHerbst: null, svHJ1: null, svOstern: null, svJahres: null,
        bemerkungen: '',
      });
    }
  }, [existingNote, reset, open]);

  const applyTextbaustein = (text: string) => {
    const name = schuelerName.split(',').reverse().map((s) => s.trim());
    const vorname = name[0] || '';
    const nachname = name[1] || '';
    const replaced = text.replace('{Vorname}', vorname).replace('{Nachname}', nachname);
    const current = bemerkungen || '';
    setValue('bemerkungen', current ? `${current}\n${replaced}` : replaced);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Noten eintragen: {schuelerName} – {fachName}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSave)} className="space-y-6">
          {/* Notes Grid */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Noten</h3>
            <div className="grid grid-cols-4 gap-3">
              <Controller
                control={control}
                name="noteHerbst"
                render={({ field }) => (
                  <NoteSelect label="Herbst" value={field.value} onChange={field.onChange} />
                )}
              />
              <Controller
                control={control}
                name="noteHJ1"
                render={({ field }) => (
                  <NoteSelect label="Halbjahr 1" value={field.value} onChange={field.onChange} />
                )}
              />
              <Controller
                control={control}
                name="noteOstern"
                render={({ field }) => (
                  <NoteSelect label="Ostern" value={field.value} onChange={field.onChange} />
                )}
              />
              <Controller
                control={control}
                name="noteJahres"
                render={({ field }) => (
                  <NoteSelect label="Jahres" value={field.value} onChange={field.onChange} />
                )}
              />
            </div>
          </div>

          {/* AV */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Arbeitsverhalten (AV)</h3>
            <div className="grid grid-cols-4 gap-3">
              {(['avHerbst', 'avHJ1', 'avOstern', 'avJahres'] as const).map((field, i) => (
                <Controller
                  key={field}
                  control={control}
                  name={field}
                  render={({ field: f }) => (
                    <AVSVSelect
                      label={['Herbst', 'HJ1', 'Ostern', 'Jahres'][i]}
                      value={f.value}
                      onChange={f.onChange}
                      konfig={avsvKonfig}
                      bereich="AV"
                    />
                  )}
                />
              ))}
            </div>
          </div>

          {/* SV */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Sozialverhalten (SV)</h3>
            <div className="grid grid-cols-4 gap-3">
              {(['svHerbst', 'svHJ1', 'svOstern', 'svJahres'] as const).map((field, i) => (
                <Controller
                  key={field}
                  control={control}
                  name={field}
                  render={({ field: f }) => (
                    <AVSVSelect
                      label={['Herbst', 'HJ1', 'Ostern', 'Jahres'][i]}
                      value={f.value}
                      onChange={f.onChange}
                      konfig={avsvKonfig}
                      bereich="SV"
                    />
                  )}
                />
              ))}
            </div>
          </div>

          {/* Bemerkungen */}
          <div className="space-y-2">
            <Label>Bemerkungen</Label>
            <Controller
              control={control}
              name="bemerkungen"
              render={({ field }) => (
                <Textarea {...field} value={field.value || ''} rows={3} placeholder="Bemerkungen..." />
              )}
            />
          </div>

          {/* Textbausteine */}
          {textbausteine.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Textbausteine</Label>
              <div className="flex flex-wrap gap-2">
                {textbausteine.map((tb) => (
                  <Button
                    key={tb.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => applyTextbaustein(tb.text)}
                  >
                    {tb.titel}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Speichern
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
