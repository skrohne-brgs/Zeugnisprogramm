import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateKlasseSchema, UpdateKlasseSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const { schuljahrId } = req.query;
  const klassen = await prisma.klasse.findMany({
    where: schuljahrId ? { schuljahrId: String(schuljahrId) } : undefined,
    include: {
      schuljahr: true,
      klassenlehrer: { include: { user: true } },
      _count: { select: { schueler: true } },
    },
    orderBy: [{ jahrgang: 'asc' }, { name: 'asc' }],
  });
  res.json({ data: klassen });
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const klasse = await prisma.klasse.findUnique({
    where: { id: req.params.id },
    include: {
      schuljahr: true,
      klassenlehrer: { include: { user: true } },
      schueler: { orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }] },
      lerngruppen: {
        include: {
          fach: true,
          lehrer: { include: { user: true } },
        },
      },
    },
  });
  if (!klasse) {
    res.status(404).json({ error: 'Klasse nicht gefunden' });
    return;
  }
  res.json({ data: klasse });
});

router.post('/', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateKlasseSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const klasse = await prisma.klasse.create({
    data: parse.data,
    include: {
      schuljahr: true,
      klassenlehrer: { include: { user: true } },
      _count: { select: { schueler: true } },
    },
  });
  res.status(201).json({ data: klasse });
});

router.put('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = UpdateKlasseSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const klasse = await prisma.klasse.update({
    where: { id: req.params.id },
    data: parse.data,
    include: {
      schuljahr: true,
      klassenlehrer: { include: { user: true } },
      _count: { select: { schueler: true } },
    },
  });
  res.json({ data: klasse });
});

router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.klasse.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

export default router;
