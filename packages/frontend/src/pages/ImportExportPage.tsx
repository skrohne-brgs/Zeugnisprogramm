import { useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Schuljahr, Klasse, ImportResult } from '@zeugnisprogramm/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Upload, Download, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

type ImportTarget = 'schueler' | 'lehrer' | 'klassen';

interface ImportStatus {
  result?: ImportResult;
  error?: string;
}

export function ImportExportPage() {
  const [importing, setImporting] = useState<ImportTarget | null>(null);
  const [importStatus, setImportStatus] = useState<Record<string, ImportStatus>>({});
  const [exportKlasseId, setExportKlasseId] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentTarget, setCurrentTarget] = useState<ImportTarget>('schueler');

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

  const klassen = klassenData?.data || [];

  const handleImport = async (target: ImportTarget, file: File) => {
    setImporting(target);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post(`/import/${target}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportStatus((prev) => ({ ...prev, [target]: { result: res.data.data } }));
      toast({ title: 'Import abgeschlossen', description: `${res.data.data.created} erstellt, ${res.data.data.updated} aktualisiert` });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Importfehler';
      setImportStatus((prev) => ({ ...prev, [target]: { error: msg } }));
      toast({ title: 'Importfehler', description: msg, variant: 'destructive' });
    } finally {
      setImporting(null);
    }
  };

  const triggerFileInput = (target: ImportTarget) => {
    setCurrentTarget(target);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImport(currentTarget, file);
      e.target.value = '';
    }
  };

  const handleExport = async (type: 'schueler' | 'lehrer') => {
    try {
      const params: Record<string, string> = {};
      if (type === 'schueler' && exportKlasseId && exportKlasseId !== 'all') {
        params.klasseId = exportKlasseId;
      } else if (activeSchuljahr) {
        params.schuljahrId = activeSchuljahr.id;
      }

      const res = await api.get(`/export/${type}`, {
        params,
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: 'Exportfehler', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Import / Export</h1>
        <p className="text-muted-foreground">Daten importieren und exportieren</p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Import Section */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Import (CSV)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ImportCard
            title="Schüler/innen importieren"
            description="CSV mit Spalten: vorname, nachname, klasseId, geschlecht, geburtsdatum, importId"
            isImporting={importing === 'schueler'}
            status={importStatus['schueler']}
            onImport={() => triggerFileInput('schueler')}
          />
          <ImportCard
            title="Lehrkräfte importieren"
            description="CSV mit Spalten: kuerzel, vorname, nachname, email"
            isImporting={importing === 'lehrer'}
            status={importStatus['lehrer']}
            onImport={() => triggerFileInput('lehrer')}
          />
          <ImportCard
            title="Klassen importieren"
            description="CSV mit Spalten: name, jahrgang, schuljahrId"
            isImporting={importing === 'klassen'}
            status={importStatus['klassen']}
            onImport={() => triggerFileInput('klassen')}
          />
        </div>
      </div>

      {/* Export Section */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Export (CSV)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Schüler/innen exportieren</CardTitle>
              <CardDescription>Schülerliste als CSV herunterladen</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-sm">Klasse (optional)</Label>
                <Select value={exportKlasseId} onValueChange={setExportKlasseId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Alle Klassen" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle Klassen</SelectItem>
                    {klassen.map((k) => (
                      <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" className="w-full" onClick={() => handleExport('schueler')}>
                <Download className="mr-2 h-4 w-4" /> Exportieren
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lehrkräfte exportieren</CardTitle>
              <CardDescription>Lehrkräfteliste als CSV herunterladen</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full mt-4" onClick={() => handleExport('lehrer')}>
                <Download className="mr-2 h-4 w-4" /> Exportieren
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ImportCard({
  title,
  description,
  isImporting,
  status,
  onImport,
}: {
  title: string;
  description: string;
  isImporting: boolean;
  status?: ImportStatus;
  onImport: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription className="text-xs">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {status?.result && (
          <div className="space-y-1 text-sm">
            <div className="flex items-center gap-1 text-green-700">
              <CheckCircle className="h-3.5 w-3.5" />
              {status.result.created} erstellt, {status.result.updated} aktualisiert
            </div>
            {status.result.errors.length > 0 && (
              <div className="text-orange-600 space-y-0.5">
                {status.result.errors.slice(0, 3).map((e, i) => (
                  <div key={i} className="flex items-start gap-1">
                    <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                    <span className="text-xs">{e}</span>
                  </div>
                ))}
                {status.result.errors.length > 3 && (
                  <span className="text-xs text-muted-foreground">
                    +{status.result.errors.length - 3} weitere Fehler
                  </span>
                )}
              </div>
            )}
          </div>
        )}
        {status?.error && (
          <div className="flex items-center gap-1 text-sm text-destructive">
            <AlertCircle className="h-3.5 w-3.5" />
            {status.error}
          </div>
        )}
        <Button variant="outline" className="w-full" onClick={onImport} disabled={isImporting}>
          {isImporting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Upload className="mr-2 h-4 w-4" />
          )}
          CSV-Datei hochladen
        </Button>
      </CardContent>
    </Card>
  );
}
