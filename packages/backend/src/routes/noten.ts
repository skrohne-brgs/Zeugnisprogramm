import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { NotenEintragSchema } from '@zeugnisprogramm/shared';
import { Server as SocketServer } from 'socket.io';

const router = Router();
router.use(authenticate);

// Attach socket.io to router via app.set('io', io)
function getIO(req: Request): SocketServer | null {
  return req.app.get('io') || null;
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const { klasseId, schuljahrId, fachId } = req.query;
  const user = req.user!;

  let lerngruppenFilter: string[] | undefined;
  if (user.role === 'LEHRER' && user.lehrer) {
    const lerngruppen = await prisma.lerngruppe.findMany({
      where: { lehrerId: user.lehrer.id },
      select: { fachId: true, klasseId: true },
    });
    // We'll use this to filter results below
    lerngruppenFilter = lerngruppen.map((lg) => `${lg.klasseId}:${lg.fachId}`);
  }

  const schuelerFilter: Record<string, unknown> = {};
  if (klasseId) {
    schuelerFilter.klasse = { id: String(klasseId) };
  }

  const where: Record<string, unknown> = {};
  if (schuljahrId) where.schuljahrId = String(schuljahrId);
  if (fachId) where.fachId = String(fachId);

  const eintraege = await prisma.notenEintrag.findMany({
    where: {
      ...where,
      ...(klasseId ? { schueler: { klasseId: String(klasseId) } } : {}),
    },
    include: {
      schueler: true,
      fach: true,
      schuljahr: true,
    },
    orderBy: [{ schueler: { nachname: 'asc' } }],
  });

  const filtered = lerngruppenFilter
    ? eintraege.filter((e) => {
        const key = `${(e.schueler as { klasseId: string }).klasseId}:${e.fachId}`;
        return lerngruppenFilter!.includes(key);
      })
    : eintraege;

  res.json({ data: filtered });
});

router.get('/klasse/:klasseId', async (req: Request, res: Response): Promise<void> => {
  const user = req.user!;
  const { schuljahrId } = req.query;

  const klasse = await prisma.klasse.findUnique({
    where: { id: req.params.klasseId },
    include: {
      schueler: { orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }] },
      lerngruppen: {
        include: { fach: true, lehrer: { include: { user: true } } },
      },
    },
  });

  if (!klasse) {
    res.status(404).json({ error: 'Klasse nicht gefunden' });
    return;
  }

  const fachIds = klasse.lerngruppen.map((lg) => lg.fachId);
  const schuelerIds = klasse.schueler.map((s) => s.id);

  const notenEintraege = await prisma.notenEintrag.findMany({
    where: {
      schuelerId: { in: schuelerIds },
      fachId: { in: fachIds },
      ...(schuljahrId ? { schuljahrId: String(schuljahrId) } : { schuljahrId: klasse.schuljahrId }),
    },
  });

  // Build a lookup map: schuelerId -> fachId -> notenEintrag
  const notenMap: Record<string, Record<string, (typeof notenEintraege)[0]>> = {};
  for (const eintrag of notenEintraege) {
    if (!notenMap[eintrag.schuelerId]) notenMap[eintrag.schuelerId] = {};
    notenMap[eintrag.schuelerId][eintrag.fachId] = eintrag;
  }

  res.json({
    data: {
      klasse,
      schueler: klasse.schueler,
      lerngruppen: klasse.lerngruppen,
      notenMap,
    },
  });
});

router.put('/:schuelerId/:fachId', async (req: Request, res: Response): Promise<void> => {
  const user = req.user!;
  const { schuelerId, fachId } = req.params;
  const { schuljahrId } = req.query;

  if (!schuljahrId) {
    res.status(400).json({ error: 'schuljahrId ist erforderlich' });
    return;
  }

  // Check permission for LEHRER
  if (user.role === 'LEHRER' && user.lehrer) {
    const schueler = await prisma.schueler.findUnique({ where: { id: schuelerId } });
    if (!schueler) {
      res.status(404).json({ error: 'Schüler nicht gefunden' });
      return;
    }
    const lerngruppe = await prisma.lerngruppe.findUnique({
      where: { klasseId_fachId: { klasseId: schueler.klasseId, fachId } },
    });
    if (!lerngruppe || lerngruppe.lehrerId !== user.lehrer.id) {
      res.status(403).json({ error: 'Keine Berechtigung für dieses Fach' });
      return;
    }
  }

  const parse = NotenEintragSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }

  const eintrag = await prisma.notenEintrag.upsert({
    where: {
      schuelerId_fachId_schuljahrId: {
        schuelerId,
        fachId,
        schuljahrId: String(schuljahrId),
      },
    },
    update: {
      ...parse.data,
      eingetragenVon: user.id,
    },
    create: {
      schuelerId,
      fachId,
      schuljahrId: String(schuljahrId),
      ...parse.data,
      eingetragenVon: user.id,
    },
    include: { fach: true, schueler: true },
  });

  // Emit socket.io event
  const io = getIO(req);
  if (io) {
    io.emit('grade:updated', {
      schuelerId,
      fachId,
      schuljahrId: String(schuljahrId),
      updatedAt: eintrag.updatedAt,
      updatedBy: user.id,
    });
  }

  res.json({ data: eintrag });
});

export default router;
