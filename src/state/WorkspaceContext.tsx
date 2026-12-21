import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  CareerStreamId,
  EvidenceEntry,
  JobApplication,
  LlmSettings,
  MasterProfile,
  ProfileSnapshot,
} from '../domain/types';
import { createEmptyProfile } from '../domain/defaults';
import { createSampleProfile } from '../domain/playbooks';
import {
  deleteApplication,
  deleteSnapshot,
  listApplications,
  listProfiles,
  listSnapshots,
  loadLlmSettings,
  saveApplication,
  saveLlmSettings,
  saveProfile,
  saveSnapshot,
} from '../storage/db';

export type AppRoute = 'landing' | 'master' | 'tailor' | 'tracker';

interface WorkspaceContextValue {
  ready: boolean;
  route: AppRoute;
  setRoute: (next: AppRoute) => void;
  profile: MasterProfile;
  applications: JobApplication[];
  snapshots: ProfileSnapshot[];
  activeApplication: JobApplication | null;
  setActiveApplicationId: (id: string | null) => void;
  llmSettings: LlmSettings;
  updateLlmSettings: (next: LlmSettings) => void;
  saving: boolean;
  lastSavedAt: string | null;
  vaultModalOpen: boolean;
  setVaultModalOpen: (open: boolean) => void;

  updateProfile: (next: MasterProfile) => void;
  resetToBlankProfile: (streamId?: CareerStreamId) => Promise<void>;
  loadSampleIntoProfile: (streamId: CareerStreamId) => Promise<void>;
  upsertEvidenceEntries: (entries: EvidenceEntry[]) => Promise<void>;
  createCheckpoint: (label: string) => Promise<void>;
  restoreCheckpoint: (snapshot: ProfileSnapshot) => Promise<void>;
  removeCheckpoint: (id: string) => Promise<void>;

  upsertApplication: (app: JobApplication) => Promise<JobApplication>;
  removeApplication: (id: string) => Promise<void>;
  duplicateApplication: (app: JobApplication) => Promise<void>;
  reloadVault: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<AppRoute>('landing');
  const [profile, setProfile] = useState<MasterProfile>(() => createEmptyProfile('software_ai'));
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [snapshots, setSnapshots] = useState<ProfileSnapshot[]>([]);
  const [activeAppId, setActiveApplicationId] = useState<string | null>(null);
  const [llmSettings, setLlmSettings] = useState<LlmSettings>(() => loadLlmSettings());
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [vaultModalOpen, setVaultModalOpen] = useState(false);

  const saveTimerRef = useRef<number | null>(null);

  const reloadVault = useCallback(async () => {
    const [storedProfiles, storedApps, storedSnaps] = await Promise.all([
      listProfiles(),
      listApplications(),
      listSnapshots(),
    ]);
    if (storedProfiles.length > 0) {
      setProfile(storedProfiles[0]);
    } else {
      const fresh = createEmptyProfile('software_ai');
      const saved = await saveProfile(fresh);
      setProfile(saved);
    }
    setApplications(storedApps);
    setSnapshots(storedSnaps);
    setLastSavedAt(new Date().toISOString());
    setReady(true);
  }, []);

  useEffect(() => {
    reloadVault();
  }, [reloadVault]);

  const updateProfile = useCallback((next: MasterProfile) => {
    setProfile(next);
    setSaving(true);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      await saveProfile(next);
      setSaving(false);
      setLastSavedAt(new Date().toISOString());
    }, 240);
  }, []);

  const resetToBlankProfile = useCallback(
    async (streamId?: CareerStreamId) => {
      const blank = createEmptyProfile(streamId ?? profile.streamId);
      blank.id = profile.id;
      blank.evidenceLedger = profile.evidenceLedger;
      setSaving(true);
      const saved = await saveProfile(blank);
      setProfile(saved);
      setSaving(false);
      setLastSavedAt(saved.updatedAt);
    },
    [profile.id, profile.streamId, profile.evidenceLedger]
  );

  const loadSampleIntoProfile = useCallback(
    async (streamId: CareerStreamId) => {
      const sample = createSampleProfile(streamId);
      sample.id = profile.id;
      sample.evidenceLedger = profile.evidenceLedger;
      setSaving(true);
      const saved = await saveProfile(sample);
      setProfile(saved);
      setSaving(false);
      setLastSavedAt(saved.updatedAt);
    },
    [profile.id, profile.evidenceLedger]
  );

  const upsertEvidenceEntries = useCallback(
    async (entries: EvidenceEntry[]) => {
      const map = new Map(profile.evidenceLedger.map((e) => [e.keyword.toLowerCase(), e]));
      for (const entry of entries) {
        map.set(entry.keyword.toLowerCase(), entry);
      }
      const next: MasterProfile = { ...profile, evidenceLedger: Array.from(map.values()) };
      const saved = await saveProfile(next);
      setProfile(saved);
      setLastSavedAt(saved.updatedAt);
    },
    [profile]
  );

  const createCheckpoint = useCallback(
    async (label: string) => {
      const snap: ProfileSnapshot = {
        id: `snap-${Date.now()}`,
        profileId: profile.id,
        label: label.trim() || `Checkpoint ${new Date().toLocaleDateString()}`,
        streamId: profile.streamId,
        resume: JSON.parse(JSON.stringify(profile.resume)),
        rawNotes: profile.rawNotes,
        createdAt: new Date().toISOString(),
      };
      setSaving(true);
      await saveSnapshot(snap);
      setSnapshots(await listSnapshots());
      setSaving(false);
      setLastSavedAt(snap.createdAt);
    },
    [profile]
  );

  const restoreCheckpoint = useCallback(
    async (snapshot: ProfileSnapshot) => {
      const restored: MasterProfile = {
        ...profile,
        streamId: snapshot.streamId,
        resume: JSON.parse(JSON.stringify(snapshot.resume)),
        rawNotes: snapshot.rawNotes,
      };
      setSaving(true);
      const saved = await saveProfile(restored);
      setProfile(saved);
      setSaving(false);
      setLastSavedAt(saved.updatedAt);
    },
    [profile]
  );

  const removeCheckpoint = useCallback(async (id: string) => {
    await deleteSnapshot(id);
    setSnapshots(await listSnapshots());
  }, []);

  const upsertApplication = useCallback(async (app: JobApplication) => {
    setSaving(true);
    const saved = await saveApplication(app);
    setApplications(await listApplications());
    setSaving(false);
    setLastSavedAt(saved.updatedAt);
    return saved;
  }, []);

  const removeApplication = useCallback(
    async (id: string) => {
      await deleteApplication(id);
      setApplications(await listApplications());
      if (activeAppId === id) setActiveApplicationId(null);
    },
    [activeAppId]
  );

  const duplicateApplication = useCallback(async (app: JobApplication) => {
    const now = new Date().toISOString();
    const copy: JobApplication = {
      ...JSON.parse(JSON.stringify(app)),
      id: `app-${Date.now()}`,
      roleTitle: `${app.roleTitle} (Copy)`,
      stage: 'saved',
      createdAt: now,
      updatedAt: now,
    };
    await saveApplication(copy);
    setApplications(await listApplications());
  }, []);

  const updateLlmSettings = useCallback((next: LlmSettings) => {
    setLlmSettings(next);
    saveLlmSettings(next);
  }, []);

  const activeApplication = applications.find((a) => a.id === activeAppId) ?? null;

  return (
    <WorkspaceContext.Provider
      value={{
        ready,
        route,
        setRoute,
        profile,
        applications,
        snapshots,
        activeApplication,
        setActiveApplicationId,
        llmSettings,
        updateLlmSettings,
        saving,
        lastSavedAt,
        vaultModalOpen,
        setVaultModalOpen,
        updateProfile,
        resetToBlankProfile,
        loadSampleIntoProfile,
        upsertEvidenceEntries,
        createCheckpoint,
        restoreCheckpoint,
        removeCheckpoint,
        upsertApplication,
        removeApplication,
        duplicateApplication,
        reloadVault,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
