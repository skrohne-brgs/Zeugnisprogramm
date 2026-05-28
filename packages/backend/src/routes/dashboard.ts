import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const activeSchuljahr = await prisma.schuljahr.findFirst({ where: { isAktiv: true } });

  const [totalKlassen, totalSchueler, totalLehrer] = await Promise.all([
    prisma.klasse.count(activeSchuljahr ? { where: { schuljahrId: activeSchuljahr.id } } : undefined),
    prisma.schueler.count(
      activeSchuljahr
        ? { where: { klasse: { schuljahrId: activeSchuljahr.id } } }
        : undefined
    ),
    prisma.lehrer.count(),
  ]);

  let gradeCompletion = 0;
  if (activeSchuljahr && totalSchueler > 0) {
    const totalFaecher = await prisma.lerngruppe.count({
      where: { klasse: { schuljahrId: activeSchuljahr.id } },
    });
    if (totalFaecher > 0) {
      const filledNoten = await prisma.notenEintrag.count({
        where: {
          schuljahrId: activeSchuljahr.id,
          NOT: { noteHJ1: null },
        },
      });
      gradeCompletion = Math.round((filledNoten / (totalSchueler * totalFaecher)) * 100);
    }
  }

  res.json({
    data: {
      totalKlassen,
      totalSchueler,
      totalLehrer,
      gradeCompletion: Math.min(gradeCompletion, 100),
      activeSchuljahr,
    },
  });
});

export default router;
