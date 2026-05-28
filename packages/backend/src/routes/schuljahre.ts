import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateSchuljahSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const schuljahre = await prisma.schuljahr.findMany({
    orderBy: { bezeichnung: 'desc' },
    include: {
      _count: { select: { klassen: true } },
    },
  });
  res.json({ data: schuljahre });
});

router.post('/', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateSchuljahSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const { bezeichnung, startDatum, endeDatum, isAktiv } = parse.data;

  const schuljahr = await prisma.schuljahr.create({
    data: {
      bezeichnung,
      startDatum: new Date(startDatum),
      endeDatum: new Date(endeDatum),
      isAktiv: isAktiv ?? false,
    },
  });
  res.status(201).json({ data: schuljahr });
});

router.put('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateSchuljahSchema.partial().safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const { bezeichnung, startDatum, endeDatum, isAktiv } = parse.data;
  const updateData: Record<string, unknown> = {};
  if (bezeichnung !== undefined) updateData.bezeichnung = bezeichnung;
  if (startDatum !== undefined) updateData.startDatum = new Date(startDatum);
  if (endeDatum !== undefined) updateData.endeDatum = new Date(endeDatum);
  if (isAktiv !== undefined) updateData.isAktiv = isAktiv;

  const schuljahr = await prisma.schuljahr.update({
    where: { id: req.params.id },
    data: updateData,
  });
  res.json({ data: schuljahr });
});

router.put('/:id/aktivieren', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.schuljahr.updateMany({ data: { isAktiv: false } });
  const schuljahr = await prisma.schuljahr.update({
    where: { id: req.params.id },
    data: { isAktiv: true },
  });
  res.json({ data: schuljahr });
});

router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.schuljahr.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

export default router;
