import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateLehrerSchema, CreateLerngruppeSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);

const includeLehrer = {
  user: {
    select: { vorname: true, nachname: true, email: true, role: true, isActive: true },
  },
};

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const lehrer = await prisma.lehrer.findMany({
    include: includeLehrer,
    orderBy: [{ user: { nachname: 'asc' } }],
  });
  res.json({ data: lehrer });
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const lehrer = await prisma.lehrer.findUnique({
    where: { id: req.params.id },
    include: {
      user: true,
      lerngruppen: {
        include: { klasse: true, fach: true },
      },
    },
  });
  if (!lehrer) {
    res.status(404).json({ error: 'Lehrer nicht gefunden' });
    return;
  }
  res.json({ data: lehrer });
});

router.post('/', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateLehrerSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const lehrer = await prisma.lehrer.create({
    data: parse.data,
    include: includeLehrer,
  });
  res.status(201).json({ data: lehrer });
});

router.put('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateLehrerSchema.partial().safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const lehrer = await prisma.lehrer.update({
    where: { id: req.params.id },
    data: parse.data,
    include: includeLehrer,
  });
  res.json({ data: lehrer });
});

router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.lehrer.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

router.get('/:id/lerngruppen', async (req: Request, res: Response): Promise<void> => {
  const lerngruppen = await prisma.lerngruppe.findMany({
    where: { lehrerId: req.params.id },
    include: {
      klasse: { include: { schuljahr: true } },
      fach: true,
    },
  });
  res.json({ data: lerngruppen });
});

router.post('/:id/lerngruppen', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const parse = CreateLerngruppeSchema.safeParse({ ...req.body, lehrerId: req.params.id });
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const lerngruppe = await prisma.lerngruppe.upsert({
    where: {
      klasseId_fachId: {
        klasseId: parse.data.klasseId,
        fachId: parse.data.fachId,
      },
    },
    update: { lehrerId: parse.data.lehrerId },
    create: parse.data,
    include: { klasse: true, fach: true, lehrer: { include: { user: true } } },
  });
  res.status(201).json({ data: lerngruppe });
});

router.delete('/:id/lerngruppen/:lerngruppeId', requireRole('ADMIN', 'SUPER_ADMIN'), async (req: Request, res: Response): Promise<void> => {
  await prisma.lerngruppe.delete({ where: { id: req.params.lerngruppeId } });
  res.json({ data: { success: true } });
});

export default router;
