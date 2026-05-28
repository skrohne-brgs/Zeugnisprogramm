import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateAGSchema, UpdateAGSchema } from '@zeugnisprogramm/shared';
import { z } from 'zod';

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const { schuljahrId } = req.query;
  const ags = await prisma.aG.findMany({
    where: schuljahrId ? { schuljahrId: String(schuljahrId) } : undefined,
    include: {
      leiter: { include: { user: true } },
      _count: { select: { schueler: true } },
    },
    orderBy: { name: 'asc' },
  });
  res.json({ data: ags });
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const ag = await prisma.aG.findUnique({
    where: { id: req.params.id },
    include: {
      leiter: { include: { user: true } },
      schueler: { include: { schueler: { include: { klasse: true } } } },
    },
  });
  if (!ag) {
    res.status(404).json({ error: 'AG nicht gefunden' });
    return;
  }
  res.json({ data: ag });
});

router.post('/', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateAGSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const ag = await prisma.aG.create({
    data: parse.data,
    include: { leiter: { include: { user: true } } },
  });
  res.status(201).json({ data: ag });
});

router.put('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = UpdateAGSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const ag = await prisma.aG.update({
    where: { id: req.params.id },
    data: parse.data,
    include: { leiter: { include: { user: true } } },
  });
  res.json({ data: ag });
});

router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.aG.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

const AddSchuelerSchema = z.object({ schuelerId: z.string().min(1) });

router.post('/:id/schueler', async (req: Request, res: Response): Promise<void> => {
  const parse = AddSchuelerSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const schuelerAG = await prisma.schuelerAG.upsert({
    where: {
      schuelerId_agId: { schuelerId: parse.data.schuelerId, agId: req.params.id },
    },
    update: {},
    create: { schuelerId: parse.data.schuelerId, agId: req.params.id },
  });
  res.status(201).json({ data: schuelerAG });
});

router.delete('/:id/schueler/:schuelerId', async (req: Request, res: Response): Promise<void> => {
  await prisma.schuelerAG.delete({
    where: {
      schuelerId_agId: { schuelerId: req.params.schuelerId, agId: req.params.id },
    },
  });
  res.json({ data: { success: true } });
});

export default router;
