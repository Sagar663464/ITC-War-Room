import type { WorkspaceSelection } from '../types/gst';

export const WORKSPACE_STORAGE_KEY = 'itc-war-room:selection:v1';

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadWorkspaceSelection(
  validGstinIds: string[],
  validPeriodIds: string[],
  storage: StorageLike | null = getDefaultStorage(),
): WorkspaceSelection {
  const fallback: WorkspaceSelection = {
    gstinId: validGstinIds[0] ?? '',
    periodId: validPeriodIds[0] ?? '',
  };

  if (!storage) return fallback;

  try {
    const raw = storage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WorkspaceSelection>;
    const gstinId =
      typeof parsed.gstinId === 'string' && validGstinIds.includes(parsed.gstinId)
        ? parsed.gstinId
        : fallback.gstinId;
    const periodId =
      typeof parsed.periodId === 'string' && validPeriodIds.includes(parsed.periodId)
        ? parsed.periodId
        : fallback.periodId;
    return { gstinId, periodId };
  } catch {
    return fallback;
  }
}

export function saveWorkspaceSelection(
  selection: WorkspaceSelection,
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(selection));
    return true;
  } catch {
    return false;
  }
}

export function clearWorkspaceSelection(
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(WORKSPACE_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted environments
  }
}
