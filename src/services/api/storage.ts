import { INITIAL_ACTIVITY, INITIAL_INCIDENTS, INITIAL_REPORTS } from '@/data/incidentsData'
import { INITIAL_MEMORIES, INITIAL_REFLECT_PATTERNS } from '@/data/memoriesData'
import {
  INITIAL_ALERTS,
  INITIAL_INTEGRATIONS,
  INITIAL_PLAYBOOKS,
  INITIAL_SERVICES,
  INITIAL_SETTINGS,
} from '@/data/servicesData'
import type {
  AlertItem,
  AppSettings,
  AuditEvent,
  DemoLabState,
  Incident,
  IntegrationHealth,
  MemoryRecord,
  Playbook,
  PostmortemReport,
  ReflectPattern,
  ServiceEntity,
} from '@/types/incident'

export const STORAGE_KEY = 'incidentiq_demo_v1'
const LEGACY_STORAGE_KEY = 'incidentiq_nexus_demo_v1'

export interface IncidentIQState {
  incidents: Incident[]
  memories: MemoryRecord[]
  reflectPatterns: ReflectPattern[]
  services: ServiceEntity[]
  alerts: AlertItem[]
  playbooks: Playbook[]
  playbookStepOutcomes: Record<string, string>
  reports: PostmortemReport[]
  activity: AuditEvent[]
  integrations: IntegrationHealth[]
  settings: AppSettings
  demoLab: DemoLabState
}

export const INITIAL_DEMO_LAB: DemoLabState = {
  currentStep: 1,
  completedSteps: [],
  primaryIncidentId: null,
  repeatIncidentId: null,
  postmortemId: null,
}

export function createSeedState(): IncidentIQState {
  return {
    incidents: structuredClone(INITIAL_INCIDENTS),
    memories: structuredClone(INITIAL_MEMORIES),
    reflectPatterns: structuredClone(INITIAL_REFLECT_PATTERNS),
    services: structuredClone(INITIAL_SERVICES),
    alerts: structuredClone(INITIAL_ALERTS),
    playbooks: structuredClone(INITIAL_PLAYBOOKS),
    playbookStepOutcomes: {},
    reports: structuredClone(INITIAL_REPORTS),
    activity: structuredClone(INITIAL_ACTIVITY),
    integrations: structuredClone(INITIAL_INTEGRATIONS),
    settings: structuredClone(INITIAL_SETTINGS),
    demoLab: structuredClone(INITIAL_DEMO_LAB),
  }
}

export function loadDemoState(): IncidentIQState {
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY)
    // Preserve existing user demo data from legacy storage key if present
    if (!raw) {
      const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY)
      if (legacy) {
        raw = legacy
        window.localStorage.setItem(STORAGE_KEY, legacy)
      }
    }
    if (!raw) {
      const seed = createSeedState()
      saveDemoState(seed)
      return seed
    }
    const parsed = JSON.parse(raw) as Partial<IncidentIQState>
    const seed = createSeedState()
    return {
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : seed.incidents,
      memories: Array.isArray(parsed.memories) ? parsed.memories : seed.memories,
      reflectPatterns: Array.isArray(parsed.reflectPatterns)
        ? parsed.reflectPatterns
        : seed.reflectPatterns,
      services: Array.isArray(parsed.services) ? parsed.services : seed.services,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : seed.alerts,
      playbooks: Array.isArray(parsed.playbooks) ? parsed.playbooks : seed.playbooks,
      playbookStepOutcomes:
        parsed.playbookStepOutcomes && typeof parsed.playbookStepOutcomes === 'object'
          ? parsed.playbookStepOutcomes
          : {},
      reports: Array.isArray(parsed.reports) ? parsed.reports : seed.reports,
      activity: Array.isArray(parsed.activity) ? parsed.activity : seed.activity,
      integrations: seed.integrations,
      settings: parsed.settings
        ? { ...seed.settings, ...parsed.settings, requireHumanVerification: true }
        : seed.settings,
      demoLab: parsed.demoLab ? { ...seed.demoLab, ...parsed.demoLab } : seed.demoLab,
    }
  } catch {
    const seed = createSeedState()
    saveDemoState(seed)
    return seed
  }
}

export function saveDemoState(state: IncidentIQState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDemoState(): IncidentIQState {
  const seed = createSeedState()
  saveDemoState(seed)
  return seed
}
