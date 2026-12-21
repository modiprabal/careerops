import type { JobApplication, MasterProfile, ProfileSnapshot } from '../domain/types';
import { normalizeResumeData } from '../domain/defaults';
import { getDb, listApplications, listProfiles, listSnapshots } from './db';

export interface VaultPayload {
  schemaVersion: 2;
  exportedAt: string;
  profiles: MasterProfile[];
  applications: JobApplication[];
  snapshots: ProfileSnapshot[];
}

export async function exportOfflineVaultJson(): Promise<string> {
  const [profiles, applications, snapshots] = await Promise.all([
    listProfiles(),
    listApplications(),
    listSnapshots(),
  ]);

  const payload: VaultPayload = {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    profiles,
    applications,
    snapshots,
  };

  return JSON.stringify(payload, null, 2);
}

export async function importOfflineVaultJson(raw: string): Promise<{
  profiles: number;
  applications: number;
  snapshots: number;
}> {
  const parsed = JSON.parse(raw) as Partial<VaultPayload> & {
    variants?: JobApplication[];
  };
  const db = await getDb();
  let pCount = 0;
  let aCount = 0;
  let sCount = 0;

  if (Array.isArray(parsed.profiles)) {
    for (const p of parsed.profiles) {
      if (p?.id && p?.resume) {
        await db.put('profiles', { ...p, resume: normalizeResumeData(p.resume) });
        pCount++;
      }
    }
  }

  const incomingApps = Array.isArray(parsed.applications)
    ? parsed.applications
    : Array.isArray(parsed.variants)
      ? parsed.variants
      : [];

  for (const app of incomingApps) {
    if (app?.id && app?.resume) {
      await db.put('applications', { ...app, resume: normalizeResumeData(app.resume) });
      aCount++;
    }
  }

  if (Array.isArray(parsed.snapshots)) {
    for (const snap of parsed.snapshots) {
      if (snap?.id && snap?.resume) {
        await db.put('snapshots', { ...snap, resume: normalizeResumeData(snap.resume) });
        sCount++;
      }
    }
  }

  return { profiles: pCount, applications: aCount, snapshots: sCount };
}
