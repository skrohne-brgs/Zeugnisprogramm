export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'LEHRER';

export type AVSVBereich = 'AV' | 'SV';

export type AVSVBuchstabe = 'A' | 'B' | 'C' | 'D' | 'E';

export interface User {
  id: string;
  email: string;
  vorname: string;
  nachname: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser extends User {
  lehrer?: {
    id: string;
    kuerzel: string;
  };
}

export interface Schuljahr {
  id: string;
  bezeichnung: string;
  startDatum: string;
  endeDatum: string;
  isAktiv: boolean;
  createdAt: string;
}

export interface Klasse {
  id: string;
  name: string;
  jahrgang: number;
  schuljahrId: string;
  klassenlehrerId?: string;
  schuljahr?: Schuljahr;
  klassenlehrer?: Lehrer;
  _count?: {
    schueler: number;
  };
}

export interface Fach {
  id: string;
  name: string;
  kuerzel: string;
  isPflichtfach: boolean;
  isKernfach: boolean;
  jahrgangVon?: number;
  jahrgangBis?: number;
  sortOrder: number;
}

export interface Lehrer {
  id: string;
  kuerzel: string;
  userId: string;
  user: {
    vorname: string;
    nachname: string;
    email: string;
  };
}

export interface Lerngruppe {
  id: string;
  klasseId: string;
  fachId: string;
  lehrerId: string;
  klasse?: Klasse;
  fach?: Fach;
  lehrer?: Lehrer;
}

export interface Schueler {
  id: string;
  vorname: string;
  nachname: string;
  geburtsdatum?: string;
  geschlecht?: string;
  klasseId: string;
  importId?: string;
  createdAt: string;
  klasse?: Klasse;
}

export interface AG {
  id: string;
  name: string;
  beschreibung?: string;
  leiterId: string;
  schuljahrId?: string;
  leiter?: Lehrer;
  _count?: {
    schueler: number;
  };
}

export interface NotenEintrag {
  id: string;
  schuelerId: string;
  fachId: string;
  schuljahrId: string;
  noteHerbst?: number;
  noteOstern?: number;
  noteHJ1?: number;
  noteJahres?: number;
  avHerbst?: AVSVBuchstabe;
  avHJ1?: AVSVBuchstabe;
  avOstern?: AVSVBuchstabe;
  avJahres?: AVSVBuchstabe;
  svHerbst?: AVSVBuchstabe;
  svHJ1?: AVSVBuchstabe;
  svOstern?: AVSVBuchstabe;
  svJahres?: AVSVBuchstabe;
  bemerkungen?: string;
  eingetragenVon?: string;
  updatedAt: string;
  createdAt: string;
}

export interface AVSVKonfiguration {
  id: string;
  buchstabe: AVSVBuchstabe;
  bereich: AVSVBereich;
  beschreibung: string;
}

export interface Textbaustein {
  id: string;
  titel: string;
  text: string;
  kategorie: string;
  jahrgang?: number;
  fachId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  data: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ImportResult {
  created: number;
  updated: number;
  errors: string[];
}

export interface DashboardStats {
  totalKlassen: number;
  totalSchueler: number;
  totalLehrer: number;
  gradeCompletion: number;
  activeSchuljahr?: Schuljahr;
}
