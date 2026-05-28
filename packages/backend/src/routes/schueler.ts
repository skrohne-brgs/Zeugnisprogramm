import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateSchuelerSchema, UpdateSchuelerSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const { klasseId, schuljahrId } = req.query;

  let klasseFilter: string | undefined = klasseId ? String(klasseId) : undefined;

  if (!klasseFilter && schuljahrId) {
    const klassen = await prisma.klasse.findMany({
      where: { schuljahrId: String(schuljahrId) },
      select: { id: true },
    });
    const klasseIds = klassen.map((k) => k.id);
    const schueler = await prisma.schueler.findMany({
      where: { klasseId: { in: klasseIds } },
      include: { klasse: { include: { schuljahr: true } } },
      orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
    });
    res.json({ data: schueler });
    return;
  }

  const schueler = await prisma.schueler.findMany({
    where: klasseFilter ? { klasseId: klasseFilter } : undefined,
    include: { klasse: { include: { schuljahr: true } } },
    orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
  });
  res.json({ data: schueler });
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const schueler = await prisma.schueler.findUnique({
    where: { id: req.params.id },
    include: {
      klasse: { include: { schuljahr: true } },
      agMitgliedschaften: { include: { ag: true } },
    },
  });
  if (!schueler) {
    res.status(404).json({ error: 'Schüler nicht gefunden' });
    return;
  }
  res.json({ data: schueler });
});

router.post('/', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateSchuelerSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const { geburtsdatum, ...rest } = parse.data;
  const schueler = await prisma.schueler.create({
    data: {
      ...rest,
      geburtsdatum: geburtsdatum ? new Date(geburtsdatum) : undefined,
    },
    include: { klasse: true },
  });
  res.status(201).json({ data: schueler });
});

router.put('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = UpdateSchuelerSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const { geburtsdatum, ...rest } = parse.data;
  const schueler = await prisma.schueler.update({
    where: { id: req.params.id },
    data: {
      ...rest,
      geburtsdatum: geburtsdatum ? new Date(geburtsdatum) : undefined,
    },
    include: { klasse: true },
  });
  res.json({ data: schueler });
});

router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.schueler.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

export default router;
