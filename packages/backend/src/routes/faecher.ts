import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateFachSchema, UpdateFachSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const faecher = await prisma.fach.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });
  res.json({ data: faecher });
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const fach = await prisma.fach.findUnique({ where: { id: req.params.id } });
  if (!fach) {
    res.status(404).json({ error: 'Fach nicht gefunden' });
    return;
  }
  res.json({ data: fach });
});

router.post('/', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateFachSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const fach = await prisma.fach.create({ data: parse.data });
  res.status(201).json({ data: fach });
});

router.put('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = UpdateFachSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const fach = await prisma.fach.update({ where: { id: req.params.id }, data: parse.data });
  res.json({ data: fach });
});

router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.fach.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

export default router;
