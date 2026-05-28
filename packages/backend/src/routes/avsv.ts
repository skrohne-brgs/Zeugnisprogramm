import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateAVSVKonfigSchema, UpdateAVSVKonfigSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const konfig = await prisma.aVSVKonfiguration.findMany({
    orderBy: [{ bereich: 'asc' }, { buchstabe: 'asc' }],
  });
  res.json({ data: konfig });
});

router.post('/', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateAVSVKonfigSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const konfig = await prisma.aVSVKonfiguration.upsert({
    where: { buchstabe_bereich: { buchstabe: parse.data.buchstabe, bereich: parse.data.bereich } },
    update: { beschreibung: parse.data.beschreibung },
    create: parse.data,
  });
  res.status(201).json({ data: konfig });
});

router.put('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = UpdateAVSVKonfigSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const konfig = await prisma.aVSVKonfiguration.update({
    where: { id: req.params.id },
    data: parse.data,
  });
  res.json({ data: konfig });
});

router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.aVSVKonfiguration.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

export default router;
