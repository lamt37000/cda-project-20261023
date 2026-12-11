export type Course = {
  id: number;
  code: string;
  name: string;
  description: string;
  maxCapacity: number;
  durationMinutes: number;
  tags: string[];
  isActive: boolean;
};

/** Data sent to create or update a course. */
export type CourseInput = Omit<Course, 'id'>;

export type CourseSearch = {
  /** Text looked for in the code, the name and the description. */
  query?: string;
  /** Types de cours: the course must have at least one of them. Empty or missing: all courses. */
  tags?: string[];
  /** 1-based page number. */
  page: number;
  pageSize: number;
};

/** Types de cours proposés dans le formulaire et le filtre (maquette Figma « Cours »). */
export const COURSE_TAGS = [
  'Cardio',
  'Muscle',
  'Relaxation',
  'Rythme',
  'Renfort',
  'Jambes',
  'Bras',
  'Abdo.',
  'Dos',
  'Souplesse',
  'Équilibre',
  'Endurance',
  'Danse',
  'Combat',
  'Hyrox',
  'HIIT',
  'Fonctionnel',
  'Circuit',
  'Running',
] as const;

/**
 * Tailwind classes of the badge of each tag: light background and dark text,
 * so the contrast stays above the WCAG AA minimum.
 */
export const COURSE_TAG_CLASSES: Record<string, string> = {
  Cardio: 'bg-orange-100 text-orange-800',
  Muscle: 'bg-violet-100 text-violet-800',
  Relaxation: 'bg-brand-lime-light text-success',
  Rythme: 'bg-cyan-100 text-cyan-800',
  Renfort: 'bg-pink-100 text-pink-800',
  Jambes: 'bg-sky-100 text-sky-800',
  Bras: 'bg-amber-100 text-amber-800',
  'Abdo.': 'bg-teal-100 text-teal-800',
  Dos: 'bg-indigo-100 text-indigo-800',
  Souplesse: 'bg-purple-100 text-purple-800',
  Équilibre: 'bg-emerald-100 text-emerald-800',
  Endurance: 'bg-red-100 text-red-800',
  Danse: 'bg-fuchsia-100 text-fuchsia-800',
  Combat: 'bg-stone-200 text-stone-800',
  Hyrox: 'bg-yellow-100 text-yellow-800',
  HIIT: 'bg-rose-100 text-rose-800',
  Fonctionnel: 'bg-blue-100 text-blue-800',
  Circuit: 'bg-green-100 text-green-800',
  Running: 'bg-slate-200 text-slate-800',
};

/** Class used for a tag that is not in `COURSE_TAG_CLASSES`. */
export const DEFAULT_TAG_CLASS = 'bg-muted text-foreground';
