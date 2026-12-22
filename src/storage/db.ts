import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  ApplicationStage,
  JobApplication,
  LlmSettings,
  MasterProfile,
  ProfileSnapshot,
  ResumeData,
} from '../domain/types';
import {
  createEmptyCoverLetter,
  createEmptyOutreach,
  normalizeResumeData,
} from '../domain/defaults';

interface LegacyVariant {
  id: string;
  profileId: string;
  streamId: MasterProfile['streamId'];
  company: string;
  roleTitle: string;
  jobDescription: string;
  status: string;
  matchScore: number;
  analysis?: JobApplication['analysis'];
  veracityAnswers?: JobApplication['veracityAnswers'];
  resume: Partial<ResumeData>;
  createdAt: string;
  updatedAt: string;
}

interface ResumeModifierDBv2 extends DBSchema {
  profiles: {
    key: string;
    value: MasterProfile;
  };
  applications: {
    key: string;
    value: JobApplication;
  };
  snapshots: {
    key: string;
    value: ProfileSnapshot;
  };
  variants: {
    key: string;
    value: LegacyVariant;
  };
}

// Preserved from the original Resume Modifier name so existing browser vaults stay intact.
const DB_NAME = 'resume-modifier-db';
const DB_VERSION = 2;
const SETTINGS_KEY = 'resume-modifier-llm-settings-v1';

let dbPromise: Promise<IDBPDatabase<ResumeModifierDBv2>> | null = null;

function mapLegacyStatus(status: string): ApplicationStage {
  if (status === 'applied') return 'applied';
  if (status === 'interviewing') return 'interview';
  if (status === 'offer') return 'offer';
  if (status === 'archived') return 'archived';
  return 'saved';
}

export function getDb(): Promise<IDBPDatabase<ResumeModifierDBv2>> {
  if (!dbPromise) {
    dbPromise = openDB<ResumeModifierDBv2>(DB_NAME, DB_VERSION, {
      async upgrade(db, oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains('profiles')) {
          db.createObjectStore('profiles', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('applications')) {
          db.createObjectStore('applications', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('snapshots')) {
          db.createObjectStore('snapshots', { keyPath: 'id' });
        }

        // Seamless migration from v1 variants -> v2 applications
        if (oldVersion < 2 && db.objectStoreNames.contains('variants')) {
          const legacyVariants = await transaction.objectStore('variants').getAll();
          const appStore = transaction.objectStore('applications');
          for (const lv of legacyVariants) {
            const normResume = normalizeResumeData(lv.resume || {});
            const migrated: JobApplication = {
              id: lv.id,
              profileId: lv.profileId,
              streamId: lv.streamId || 'software_ai',
              company: lv.company || 'Target Company',
              roleTitle: lv.roleTitle || 'Target Role',
              location: '',
              workMode: 'hybrid',
              compensation: '',
              jobUrl: '',
              stage: mapLegacyStatus(lv.status),
              appliedDate: lv.status === 'applied' ? (lv.createdAt || '').slice(0, 10) : '',
              followUpDate: '',
              notes: '',
              jobDescription: lv.jobDescription || '',
              matchScore: lv.matchScore ?? 0,
              analysis: lv.analysis,
              veracityAnswers: lv.veracityAnswers ?? [],
              resume: normResume,
              coverLetter: createEmptyCoverLetter(normResume.name, lv.company, lv.roleTitle),
              outreach: createEmptyOutreach(),
              createdAt: lv.createdAt || new Date().toISOString(),
              updatedAt: lv.updatedAt || new Date().toISOString(),
            };
            await appStore.put(migrated);
          }
        }
      },
    });
  }
  return dbPromise;
}

export async function listProfiles(): Promise<MasterProfile[]> {
  const db = await getDb();
  const items = await db.getAll('profiles');
  return items
    .map((p) => ({ ...p, resume: normalizeResumeData(p.resume) }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveProfile(profile: MasterProfile): Promise<MasterProfile> {
  const db = await getDb();
  const next: MasterProfile = {
    ...profile,
    resume: normalizeResumeData(profile.resume),
    updatedAt: new Date().toISOString(),
  };
  await db.put('profiles', next);
  return next;
}

export async function listApplications(): Promise<JobApplication[]> {
  const db = await getDb();
  const items = await db.getAll('applications');
  return items
    .map((app) => ({ ...app, resume: normalizeResumeData(app.resume) }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveApplication(app: JobApplication): Promise<JobApplication> {
  const db = await getDb();
  const next: JobApplication = {
    ...app,
    resume: normalizeResumeData(app.resume),
    updatedAt: new Date().toISOString(),
  };
  await db.put('applications', next);
  return next;
}

export async function deleteApplication(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('applications', id);
}

export async function listSnapshots(): Promise<ProfileSnapshot[]> {
  const db = await getDb();
  const items = await db.getAll('snapshots');
  return items
    .map((s) => ({ ...s, resume: normalizeResumeData(s.resume) }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveSnapshot(snapshot: ProfileSnapshot): Promise<void> {
  const db = await getDb();
  await db.put('snapshots', snapshot);
}

export async function deleteSnapshot(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('snapshots', id);
}

export const DEFAULT_MODELS: Record<LlmSettings['provider'], string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest',
};

export function loadLlmSettings(): LlmSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { provider: 'gemini', apiKey: '', model: DEFAULT_MODELS.gemini };
    }
    const parsed = JSON.parse(raw) as Partial<LlmSettings>;
    const provider = parsed.provider ?? 'gemini';
    return {
      provider,
      apiKey: parsed.apiKey ?? '',
      model: parsed.model || DEFAULT_MODELS[provider],
    };
  } catch {
    return { provider: 'gemini', apiKey: '', model: DEFAULT_MODELS.gemini };
  }
}

export function saveLlmSettings(settings: LlmSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
