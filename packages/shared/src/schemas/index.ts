import { z } from 'zod';

export const UserRoleSchema = z.enum(['SUPER_ADMIN', 'ADMIN', 'LEHRER']);

export const AVSVBereichSchema = z.enum(['AV', 'SV']);

export const AVSVBuchstabeSchema = z.enum(['A', 'B', 'C', 'D', 'E']);

export const LoginSchema = z.object({
  email: z.string().email('Ungültige E-Mail-Adresse'),
  password: z.string().min(6, 'Passwort muss mindestens 6 Zeichen haben'),
});

export const CreateUserSchema = z.object({
  email: z.string().email('Ungültige E-Mail-Adresse'),
  password: z.string().min(8, 'Passwort muss mindestens 8 Zeichen haben'),
  vorname: z.string().min(1, 'Vorname ist erforderlich'),
  nachname: z.string().min(1, 'Nachname ist erforderlich'),
  role: UserRoleSchema,
  kuerzel: z.string().optional(), // for LEHRER role
});

export const UpdateUserSchema = z.object({
  email: z.string().email().optional(),
  vorname: z.string().min(1).optional(),
  nachname: z.string().min(1).optional(),
  role: UserRoleSchema.optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).optional(),
});

export const CreateSchuljahSchema = z.object({
  bezeichnung: z.string().min(1, 'Bezeichnung ist erforderlich'),
  startDatum: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  endeDatum: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  isAktiv: z.boolean().optional().default(false),
});

export const CreateKlasseSchema = z.object({
  name: z.string().min(1, 'Klassenname ist erforderlich'),
  jahrgang: z.number().int().min(5).max(13),
  schuljahrId: z.string().min(1, 'Schuljahr ist erforderlich'),
  klassenlehrerId: z.string().optional(),
});

export const UpdateKlasseSchema = CreateKlasseSchema.partial();

export const CreateFachSchema = z.object({
  name: z.string().min(1, 'Fachname ist erforderlich'),
  kuerzel: z.string().min(1, 'Kürzel ist erforderlich'),
  isPflichtfach: z.boolean().optional().default(true),
  isKernfach: z.boolean().optional().default(false),
  jahrgangVon: z.number().int().min(5).max(13).optional(),
  jahrgangBis: z.number().int().min(5).max(13).optional(),
  sortOrder: z.number().int().optional().default(0),
});

export const UpdateFachSchema = CreateFachSchema.partial();

export const CreateLehrerSchema = z.object({
  kuerzel: z.string().min(1, 'Kürzel ist erforderlich'),
  userId: z.string().min(1, 'User-ID ist erforderlich'),
});

export const CreateLerngruppeSchema = z.object({
  klasseId: z.string().min(1),
  fachId: z.string().min(1),
  lehrerId: z.string().min(1),
});

export const CreateSchuelerSchema = z.object({
  vorname: z.string().min(1, 'Vorname ist erforderlich'),
  nachname: z.string().min(1, 'Nachname ist erforderlich'),
  geburtsdatum: z.string().optional(),
  geschlecht: z.enum(['m', 'w', 'd']).optional(),
  klasseId: z.string().min(1, 'Klasse ist erforderlich'),
  importId: z.string().optional(),
});

export const UpdateSchuelerSchema = CreateSchuelerSchema.partial();

export const CreateAGSchema = z.object({
  name: z.string().min(1, 'Name ist erforderlich'),
  beschreibung: z.string().optional(),
  leiterId: z.string().min(1, 'Leiter ist erforderlich'),
  schuljahrId: z.string().optional(),
});

export const UpdateAGSchema = CreateAGSchema.partial();

const NoteSchema = z.number().int().min(1).max(6).nullable().optional();

export const NotenEintragSchema = z.object({
  noteHerbst: NoteSchema,
  noteOstern: NoteSchema,
  noteHJ1: NoteSchema,
  noteJahres: NoteSchema,
  avHerbst: AVSVBuchstabeSchema.nullable().optional(),
  avHJ1: AVSVBuchstabeSchema.nullable().optional(),
  avOstern: AVSVBuchstabeSchema.nullable().optional(),
  avJahres: AVSVBuchstabeSchema.nullable().optional(),
  svHerbst: AVSVBuchstabeSchema.nullable().optional(),
  svHJ1: AVSVBuchstabeSchema.nullable().optional(),
  svOstern: AVSVBuchstabeSchema.nullable().optional(),
  svJahres: AVSVBuchstabeSchema.nullable().optional(),
  bemerkungen: z.string().optional(),
});

export const CreateAVSVKonfigSchema = z.object({
  buchstabe: AVSVBuchstabeSchema,
  bereich: AVSVBereichSchema,
  beschreibung: z.string().min(1, 'Beschreibung ist erforderlich'),
});

export const UpdateAVSVKonfigSchema = z.object({
  beschreibung: z.string().min(1, 'Beschreibung ist erforderlich'),
});

export const CreateTextbausteinSchema = z.object({
  titel: z.string().min(1, 'Titel ist erforderlich'),
  text: z.string().min(1, 'Text ist erforderlich'),
  kategorie: z.string().min(1, 'Kategorie ist erforderlich'),
  jahrgang: z.number().int().min(5).max(13).optional(),
  fachId: z.string().optional(),
});

export const UpdateTextbausteinSchema = CreateTextbausteinSchema.partial();

export type LoginInput = z.infer<typeof LoginSchema>;
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type CreateSchuljahInput = z.infer<typeof CreateSchuljahSchema>;
export type CreateKlasseInput = z.infer<typeof CreateKlasseSchema>;
export type UpdateKlasseInput = z.infer<typeof UpdateKlasseSchema>;
export type CreateFachInput = z.infer<typeof CreateFachSchema>;
export type UpdateFachInput = z.infer<typeof UpdateFachSchema>;
export type CreateLehrerInput = z.infer<typeof CreateLehrerSchema>;
export type CreateLerngruppeInput = z.infer<typeof CreateLerngruppeSchema>;
export type CreateSchuelerInput = z.infer<typeof CreateSchuelerSchema>;
export type UpdateSchuelerInput = z.infer<typeof UpdateSchuelerSchema>;
export type CreateAGInput = z.infer<typeof CreateAGSchema>;
export type UpdateAGInput = z.infer<typeof UpdateAGSchema>;
export type NotenEintragInput = z.infer<typeof NotenEintragSchema>;
export type CreateAVSVKonfigInput = z.infer<typeof CreateAVSVKonfigSchema>;
export type UpdateAVSVKonfigInput = z.infer<typeof UpdateAVSVKonfigSchema>;
export type CreateTextbausteinInput = z.infer<typeof CreateTextbausteinSchema>;
export type UpdateTextbausteinInput = z.infer<typeof UpdateTextbausteinSchema>;
