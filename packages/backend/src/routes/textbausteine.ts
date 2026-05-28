import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { CreateTextbausteinSchema, UpdateTextbausteinSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const { kategorie, jahrgang, fachId } = req.query;
  const bausteine = await prisma.textbaustein.findMany({
    where: {
      ...(kategorie ? { kategorie: String(kategorie) } : {}),
      ...(jahrgang ? { OR: [{ jahrgang: Number(jahrgang) }, { jahrgang: null }] } : {}),
      ...(fachId ? { OR: [{ fachId: String(fachId) }, { fachId: null }] } : {}),
    },
    include: { fach: true },
    orderBy: [{ kategorie: 'asc' }, { titel: 'asc' }],
  });
  res.json({ data: bausteine });
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  const parse = CreateTextbausteinSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const baustein = await prisma.textbaustein.create({
    data: parse.data,
    include: { fach: true },
  });
  res.status(201).json({ data: baustein });
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const parse = UpdateTextbausteinSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const baustein = await prisma.textbaustein.update({
    where: { id: req.params.id },
    data: parse.data,
    include: { fach: true },
  });
  res.json({ data: baustein });
});

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  await prisma.textbaustein.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

export default router;
