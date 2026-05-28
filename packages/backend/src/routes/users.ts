import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { CreateUserSchema, UpdateUserSchema } from '@zeugnisprogramm/shared';

const router = Router();
router.use(authenticate);
router.use(requireRole('ADMIN', 'SUPER_ADMIN'));

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const users = await prisma.user.findMany({
    include: { lehrer: true },
    orderBy: [{ nachname: 'asc' }, { vorname: 'asc' }],
  });
  res.json({
    data: users.map((u: typeof users[0]) => ({
      id: u.id,
      email: u.email,
      vorname: u.vorname,
      nachname: u.nachname,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      lehrer: u.lehrer,
    })),
  });
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  const parse = CreateUserSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const { email, password, vorname, nachname, role, kuerzel } = parse.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'E-Mail-Adresse bereits vergeben' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      vorname,
      nachname,
      role,
      ...(role === 'LEHRER' && kuerzel
        ? {
            lehrer: {
              create: { kuerzel },
            },
          }
        : {}),
    },
    include: { lehrer: true },
  });

  res.status(201).json({
    data: {
      id: user.id,
      email: user.email,
      vorname: user.vorname,
      nachname: user.nachname,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lehrer: user.lehrer,
    },
  });
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const parse = UpdateUserSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }

  const { password, ...rest } = parse.data;
  const updateData: Record<string, unknown> = { ...rest };

  if (password) {
    updateData.passwordHash = await bcrypt.hash(password, 12);
  }

  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: updateData,
    include: { lehrer: true },
  });

  res.json({
    data: {
      id: user.id,
      email: user.email,
      vorname: user.vorname,
      nachname: user.nachname,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lehrer: user.lehrer,
    },
  });
});

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  if (req.params.id === req.user!.id) {
    res.status(400).json({ error: 'Eigenes Konto kann nicht gelöscht werden' });
    return;
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ data: { success: true } });
});

export default router;
