import { PrismaClient, AVSVBuchstabe, AVSVBereich } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create SUPER_ADMIN user
  const adminPasswordHash = await bcrypt.hash('Admin1234!', 12);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@schule.de' },
    update: {},
    create: {
      email: 'admin@schule.de',
      passwordHash: adminPasswordHash,
      vorname: 'Admin',
      nachname: 'Schulleitung',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  });
  console.log('Created admin user:', adminUser.email);

  // Create example teacher user
  const lehrerPasswordHash = await bcrypt.hash('Lehrer1234!', 12);
  const lehrerUser = await prisma.user.upsert({
    where: { email: 'mueller@schule.de' },
    update: {},
    create: {
      email: 'mueller@schule.de',
      passwordHash: lehrerPasswordHash,
      vorname: 'Anna',
      nachname: 'Müller',
      role: 'LEHRER',
      isActive: true,
      lehrer: {
        create: { kuerzel: 'MÜL' },
      },
    },
  });
  console.log('Created lehrer user:', lehrerUser.email);

  // AV/SV Konfiguration
  const avsvLabels: { buchstabe: AVSVBuchstabe; beschreibung: string }[] = [
    { buchstabe: 'A', beschreibung: 'sehr gut ausgeprägt' },
    { buchstabe: 'B', beschreibung: 'gut ausgeprägt' },
    { buchstabe: 'C', beschreibung: 'überwiegend ausgeprägt' },
    { buchstabe: 'D', beschreibung: 'eingeschränkt ausgeprägt' },
    { buchstabe: 'E', beschreibung: 'nicht ausgeprägt' },
  ];

  for (const bereich of ['AV', 'SV'] as AVSVBereich[]) {
    for (const label of avsvLabels) {
      await prisma.aVSVKonfiguration.upsert({
        where: { buchstabe_bereich: { buchstabe: label.buchstabe, bereich } },
        update: { beschreibung: label.beschreibung },
        create: { buchstabe: label.buchstabe, bereich, beschreibung: label.beschreibung },
      });
    }
  }
  console.log('Created AV/SV Konfiguration');

  // Fächer
  const faecher = [
    { name: 'Deutsch', kuerzel: 'De', isPflichtfach: true, isKernfach: true, sortOrder: 1 },
    { name: 'Mathematik', kuerzel: 'Ma', isPflichtfach: true, isKernfach: true, sortOrder: 2 },
    { name: 'Englisch', kuerzel: 'En', isPflichtfach: true, isKernfach: true, sortOrder: 3 },
    { name: 'Französisch', kuerzel: 'Fr', isPflichtfach: false, isKernfach: false, sortOrder: 4 },
    { name: 'Latein', kuerzel: 'La', isPflichtfach: false, isKernfach: false, sortOrder: 5 },
    { name: 'Biologie', kuerzel: 'Bi', isPflichtfach: true, isKernfach: false, sortOrder: 6 },
    { name: 'Chemie', kuerzel: 'Ch', isPflichtfach: true, isKernfach: false, sortOrder: 7, jahrgangVon: 7 },
    { name: 'Physik', kuerzel: 'Ph', isPflichtfach: true, isKernfach: false, sortOrder: 8, jahrgangVon: 7 },
    { name: 'Geschichte', kuerzel: 'Ge', isPflichtfach: true, isKernfach: false, sortOrder: 9 },
    { name: 'Erdkunde', kuerzel: 'Ek', isPflichtfach: true, isKernfach: false, sortOrder: 10 },
    { name: 'Politik-Wirtschaft', kuerzel: 'PW', isPflichtfach: true, isKernfach: false, sortOrder: 11, jahrgangVon: 8 },
    { name: 'Religion', kuerzel: 'Re', isPflichtfach: true, isKernfach: false, sortOrder: 12 },
    { name: 'Musik', kuerzel: 'Mu', isPflichtfach: true, isKernfach: false, sortOrder: 13 },
    { name: 'Kunst', kuerzel: 'Ku', isPflichtfach: true, isKernfach: false, sortOrder: 14 },
    { name: 'Sport', kuerzel: 'Sp', isPflichtfach: true, isKernfach: false, sortOrder: 15 },
    { name: 'Informatik', kuerzel: 'If', isPflichtfach: false, isKernfach: false, sortOrder: 16, jahrgangVon: 5 },
  ];

  for (const fach of faecher) {
    await prisma.fach.upsert({
      where: { kuerzel: fach.kuerzel },
      update: {},
      create: fach,
    });
  }
  console.log('Created Fächer');

  // Schuljahr
  const schuljahr = await prisma.schuljahr.upsert({
    where: { bezeichnung: '2024/2025' },
    update: {},
    create: {
      bezeichnung: '2024/2025',
      startDatum: new Date('2024-08-01'),
      endeDatum: new Date('2025-07-31'),
      isAktiv: true,
    },
  });
  console.log('Created Schuljahr:', schuljahr.bezeichnung);

  // Example Klassen
  const klasse5a = await prisma.klasse.upsert({
    where: { name_schuljahrId: { name: '5a', schuljahrId: schuljahr.id } },
    update: {},
    create: {
      name: '5a',
      jahrgang: 5,
      schuljahrId: schuljahr.id,
    },
  });

  const klasse7b = await prisma.klasse.upsert({
    where: { name_schuljahrId: { name: '7b', schuljahrId: schuljahr.id } },
    update: {},
    create: {
      name: '7b',
      jahrgang: 7,
      schuljahrId: schuljahr.id,
    },
  });
  console.log('Created Klassen: 5a, 7b');

  // Example Textbausteine
  const textbausteine = [
    {
      titel: 'Versetzung',
      text: '{Vorname} {Nachname} wird in die nächste Klasse versetzt.',
      kategorie: 'Versetzung',
    },
    {
      titel: 'Nicht versetzt',
      text: '{Vorname} {Nachname} wird nicht versetzt.',
      kategorie: 'Versetzung',
    },
    {
      titel: 'Aktive Mitarbeit',
      text: '{Vorname} beteiligt sich aktiv und konstruktiv am Unterricht.',
      kategorie: 'Bemerkungen',
    },
    {
      titel: 'Bemüht',
      text: '{Vorname} ist stets bemüht, die gesteckten Ziele zu erreichen.',
      kategorie: 'Bemerkungen',
    },
    {
      titel: 'Soziales Engagement',
      text: '{Vorname} zeigt ein vorbildliches Sozialverhalten und unterstützt Mitschülerinnen und Mitschüler.',
      kategorie: 'Sozialverhalten',
    },
  ];

  for (const baustein of textbausteine) {
    const existing = await prisma.textbaustein.findFirst({ where: { titel: baustein.titel } });
    if (!existing) {
      await prisma.textbaustein.create({ data: baustein });
    }
  }
  console.log('Created Textbausteine');

  console.log('\nSeed completed successfully!');
  console.log('Admin login: admin@schule.de / Admin1234!');
  console.log('Lehrer login: mueller@schule.de / Lehrer1234!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
