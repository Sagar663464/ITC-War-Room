import { ImsBridgeView } from './components/ImsBridgeView';
import { ImportPacksView } from './components/ImportPacksView';
import { OverviewView } from './components/OverviewView';
import { ReconcileView } from './components/ReconcileView';
import { TopBar } from './components/TopBar';
import { VendorsView } from './components/VendorsView';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';

function WorkspaceShell() {
  const { activeTab } = useWorkspace();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'overview' && <OverviewView />}
        {activeTab === 'reconcile' && <ReconcileView />}
        {activeTab === 'vendors' && <VendorsView />}
        {activeTab === 'ims-bridge' && <ImsBridgeView />}
        {activeTab === 'import' && <ImportPacksView />}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12px] text-[#64748B] sm:px-6">
          <span>itc-war-room · Client-side GST reconciliation workspace</span>
          <span>Sample figures shown for demonstration · Zero backend</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <WorkspaceProvider>
      <WorkspaceShell />
    </WorkspaceProvider>
  );
}
