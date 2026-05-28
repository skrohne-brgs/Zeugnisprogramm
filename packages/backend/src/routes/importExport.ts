import { Router, Request, Response } from 'express';
import multer from 'multer';
import Papa from 'papaparse';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticate);
router.use(requireRole('ADMIN', 'SUPER_ADMIN'));

const upload = multer({ storage: multer.memoryStorage() });

// ---- Import Schüler ----
router.post('/schueler', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: 'Keine Datei hochgeladen' });
    return;
  }

  const csvText = req.file.buffer.toString('utf-8');
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const errors: string[] = [];
  let created = 0;
  let updated = 0;

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    const rowNum = i + 2;

    const vorname = row['vorname']?.trim();
    const nachname = row['nachname']?.trim();
    const klasseId = row['klasseId']?.trim();
    const importId = row['importId']?.trim();

    if (!vorname || !nachname || !klasseId) {
      errors.push(`Zeile ${rowNum}: vorname, nachname und klasseId sind erforderlich`);
      continue;
    }

    // Verify klasse exists
    const klasse = await prisma.klasse.findUnique({ where: { id: klasseId } });
    if (!klasse) {
      errors.push(`Zeile ${rowNum}: Klasse mit ID "${klasseId}" nicht gefunden`);
      continue;
    }

    try {
      if (importId) {
        const existing = await prisma.schueler.findFirst({ where: { importId } });
        if (existing) {
          await prisma.schueler.update({
            where: { id: existing.id },
            data: {
              vorname,
              nachname,
              klasseId,
              geschlecht: row['geschlecht']?.trim() || undefined,
              geburtsdatum: row['geburtsdatum'] ? new Date(row['geburtsdatum']) : undefined,
            },
          });
          updated++;
        } else {
          await prisma.schueler.create({
            data: {
              vorname,
              nachname,
              klasseId,
              importId,
              geschlecht: row['geschlecht']?.trim() || undefined,
              geburtsdatum: row['geburtsdatum'] ? new Date(row['geburtsdatum']) : undefined,
            },
          });
          created++;
        }
      } else {
        await prisma.schueler.create({
          data: {
            vorname,
            nachname,
            klasseId,
            geschlecht: row['geschlecht']?.trim() || undefined,
            geburtsdatum: row['geburtsdatum'] ? new Date(row['geburtsdatum']) : undefined,
          },
        });
        created++;
      }
    } catch (err: unknown) {
      errors.push(`Zeile ${rowNum}: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
    }
  }

  res.json({ data: { created, updated, errors } });
});

// ---- Import Lehrer ----
router.post('/lehrer', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: 'Keine Datei hochgeladen' });
    return;
  }

  const csvText = req.file.buffer.toString('utf-8');
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const errors: string[] = [];
  let created = 0;
  let updated = 0;

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    const rowNum = i + 2;

    const kuerzel = row['kuerzel']?.trim();
    const vorname = row['vorname']?.trim();
    const nachname = row['nachname']?.trim();
    const email = row['email']?.trim();

    if (!kuerzel || !vorname || !nachname || !email) {
      errors.push(`Zeile ${rowNum}: kuerzel, vorname, nachname und email sind erforderlich`);
      continue;
    }

    try {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        const existingLehrer = await prisma.lehrer.findUnique({ where: { userId: existingUser.id } });
        if (existingLehrer) {
          await prisma.lehrer.update({ where: { id: existingLehrer.id }, data: { kuerzel } });
          updated++;
        } else {
          await prisma.lehrer.create({ data: { kuerzel, userId: existingUser.id } });
          created++;
        }
      } else {
        const bcrypt = await import('bcrypt');
        const passwordHash = await bcrypt.hash('Temp1234!', 12);
        await prisma.user.create({
          data: {
            email,
            vorname,
            nachname,
            passwordHash,
            role: 'LEHRER',
            lehrer: { create: { kuerzel } },
          },
        });
        created++;
      }
    } catch (err: unknown) {
      errors.push(`Zeile ${rowNum}: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
    }
  }

  res.json({ data: { created, updated, errors } });
});

// ---- Import Klassen ----
router.post('/klassen', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: 'Keine Datei hochgeladen' });
    return;
  }

  const csvText = req.file.buffer.toString('utf-8');
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const errors: string[] = [];
  let created = 0;
  let updated = 0;

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    const rowNum = i + 2;

    const name = row['name']?.trim();
    const jahrgang = parseInt(row['jahrgang']?.trim() || '', 10);
    const schuljahrId = row['schuljahrId']?.trim();

    if (!name || isNaN(jahrgang) || !schuljahrId) {
      errors.push(`Zeile ${rowNum}: name, jahrgang und schuljahrId sind erforderlich`);
      continue;
    }

    if (jahrgang < 5 || jahrgang > 13) {
      errors.push(`Zeile ${rowNum}: Jahrgang muss zwischen 5 und 13 liegen`);
      continue;
    }

    try {
      const existing = await prisma.klasse.findUnique({
        where: { name_schuljahrId: { name, schuljahrId } },
      });
      if (existing) {
        await prisma.klasse.update({ where: { id: existing.id }, data: { jahrgang } });
        updated++;
      } else {
        await prisma.klasse.create({ data: { name, jahrgang, schuljahrId } });
        created++;
      }
    } catch (err: unknown) {
      errors.push(`Zeile ${rowNum}: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
    }
  }

  res.json({ data: { created, updated, errors } });
});

// ---- Export Schüler ----
router.get('/schueler', async (req: Request, res: Response): Promise<void> => {
  const { klasseId, schuljahrId } = req.query;

  let where: Record<string, unknown> = {};
  if (klasseId) where.klasseId = String(klasseId);
  else if (schuljahrId) {
    const klassen = await prisma.klasse.findMany({
      where: { schuljahrId: String(schuljahrId) },
      select: { id: true },
    });
    where.klasseId = { in: klassen.map((k) => k.id) };
  }

  const schueler = await prisma.schueler.findMany({
    where,
    include: { klasse: true },
    orderBy: [{ klasse: { name: 'asc' } }, { nachname: 'asc' }, { vorname: 'asc' }],
  });

  const rows = schueler.map((s) => ({
    id: s.id,
    importId: s.importId || '',
    vorname: s.vorname,
    nachname: s.nachname,
    geburtsdatum: s.geburtsdatum?.toISOString().split('T')[0] || '',
    geschlecht: s.geschlecht || '',
    klasseId: s.klasseId,
    klassenname: s.klasse.name,
  }));

  const csv = Papa.unparse(rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="schueler.csv"');
  res.send(csv);
});

// ---- Export Lehrer ----
router.get('/lehrer', async (_req: Request, res: Response): Promise<void> => {
  const lehrer = await prisma.lehrer.findMany({
    include: { user: true },
    orderBy: [{ user: { nachname: 'asc' } }],
  });

  const rows = lehrer.map((l) => ({
    id: l.id,
    kuerzel: l.kuerzel,
    vorname: l.user.vorname,
    nachname: l.user.nachname,
    email: l.user.email,
    isActive: l.user.isActive,
  }));

  const csv = Papa.unparse(rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="lehrer.csv"');
  res.send(csv);
});

export default router;
