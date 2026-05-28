import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { LoginSchema } from '@zeugnisprogramm/shared';

const router = Router();

function generateAccessToken(userId: string, email: string, role: string): string {
  return jwt.sign(
    { userId, email, role },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' } as jwt.SignOptions
  );
}

function generateRefreshToken(userId: string): string {
  return jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' } as jwt.SignOptions
  );
}

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const parse = LoginSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.errors[0].message });
    return;
  }
  const { email, password } = parse.data;

  const user = await prisma.user.findUnique({
    where: { email },
    include: { lehrer: true },
  });

  if (!user || !user.isActive) {
    res.status(401).json({ error: 'Ungültige Anmeldedaten' });
    return;
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    res.status(401).json({ error: 'Ungültige Anmeldedaten' });
    return;
  }

  const accessToken = generateAccessToken(user.id, user.email, user.role);
  const refreshTokenValue = generateRefreshToken(user.id);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await prisma.refreshToken.create({
    data: {
      token: refreshTokenValue,
      userId: user.id,
      expiresAt,
    },
  });

  res.cookie('refreshToken', refreshTokenValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    data: {
      accessToken,
      user: {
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
    },
  });
});

router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const refreshTokenValue = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!refreshTokenValue) {
    res.status(401).json({ error: 'Kein Refresh-Token' });
    return;
  }

  try {
    const payload = jwt.verify(refreshTokenValue, process.env.JWT_REFRESH_SECRET!) as { userId: string };

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshTokenValue },
      include: { user: true },
    });

    if (!storedToken || storedToken.expiresAt < new Date() || !storedToken.user.isActive) {
      res.status(401).json({ error: 'Ungültiger Refresh-Token' });
      return;
    }

    const accessToken = generateAccessToken(storedToken.user.id, storedToken.user.email, storedToken.user.role);
    res.json({ data: { accessToken } });
  } catch {
    res.status(401).json({ error: 'Ungültiger Refresh-Token' });
  }
});

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  const refreshTokenValue = req.cookies?.refreshToken || req.body?.refreshToken;
  if (refreshTokenValue) {
    await prisma.refreshToken.deleteMany({ where: { token: refreshTokenValue } }).catch(() => {});
  }
  res.clearCookie('refreshToken');
  res.json({ data: { success: true } });
});

router.get('/me', authenticate, async (req: Request, res: Response): Promise<void> => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { lehrer: true },
  });
  if (!user) {
    res.status(404).json({ error: 'Benutzer nicht gefunden' });
    return;
  }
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

export default router;
