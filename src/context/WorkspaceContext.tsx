import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { SAMPLE_GSTINS, SAMPLE_PERIODS, getPeriodSnapshot } from '../data/sampleData';
import type {
  GstinEntity,
  ParsedDataset,
  PeriodSnapshot,
  TabId,
  TaxPeriod,
} from '../types/gst';
import { loadWorkspaceSelection, saveWorkspaceSelection } from '../utils/storage';

interface WorkspaceContextValue {
  gstins: GstinEntity[];
  periods: TaxPeriod[];
  activeGstin: GstinEntity;
  activePeriod: TaxPeriod;
  activeTab: TabId;
  snapshot: PeriodSnapshot;
  parsedDataset: ParsedDataset | null;
  setGstinId: (id: string) => void;
  setPeriodId: (id: string) => void;
  setActiveTab: (tab: TabId) => void;
  setParsedDataset: (dataset: ParsedDataset | null) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const validGstinIds = useMemo(() => SAMPLE_GSTINS.map((g) => g.id), []);
  const validPeriodIds = useMemo(() => SAMPLE_PERIODS.map((p) => p.id), []);

  const initialSelection = useMemo(
    () => loadWorkspaceSelection(validGstinIds, validPeriodIds),
    [validGstinIds, validPeriodIds],
  );

  const [gstinId, setGstinIdState] = useState<string>(initialSelection.gstinId);
  const [periodId, setPeriodIdState] = useState<string>(initialSelection.periodId);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [parsedDataset, setParsedDataset] = useState<ParsedDataset | null>(null);

  const setGstinId = (nextId: string) => {
    setGstinIdState(nextId);
    saveWorkspaceSelection({ gstinId: nextId, periodId });
  };

  const setPeriodId = (nextId: string) => {
    setPeriodIdState(nextId);
    saveWorkspaceSelection({ gstinId, periodId: nextId });
  };

  const activeGstin = useMemo(
    () => SAMPLE_GSTINS.find((g) => g.id === gstinId) ?? SAMPLE_GSTINS[0],
    [gstinId],
  );

  const activePeriod = useMemo(
    () => SAMPLE_PERIODS.find((p) => p.id === periodId) ?? SAMPLE_PERIODS[0],
    [periodId],
  );

  const snapshot = useMemo(
    () => getPeriodSnapshot(activeGstin.id, activePeriod.id),
    [activeGstin.id, activePeriod.id],
  );

  const value: WorkspaceContextValue = {
    gstins: SAMPLE_GSTINS,
    periods: SAMPLE_PERIODS,
    activeGstin,
    activePeriod,
    activeTab,
    snapshot,
    parsedDataset,
    setGstinId,
    setPeriodId,
    setActiveTab,
    setParsedDataset,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
