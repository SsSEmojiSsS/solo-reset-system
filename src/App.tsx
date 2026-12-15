import React, { useMemo, useState } from 'react';
import { BottomNav } from './components/layout/BottomNav';
import { AwakeningFlow } from './components/onboarding/AwakeningFlow';
import { Map66Screen } from './components/screens/Map66Screen';
import { QuestsScreen } from './components/screens/QuestsScreen';
import { StatusScreen } from './components/screens/StatusScreen';
import { SystemAIScreen } from './components/screens/SystemAIScreen';
import { SystemModal } from './components/ui/SystemModal';
import { TravelModeModal } from './components/ui/TravelModeModal';
import { SystemProvider, useSystem } from './context/SystemContext';
import type { TabId } from './types/system';

const MainAppShell: React.FC = () => {
  const {
    state,
    todayRecord,
    activeNotification,
    dismissNotification,
    travelModalOpen,
    closeTravelModal,
    enableTravelMode,
  } = useSystem();
  const [activeTab, setActiveTab] = useState<TabId>('quests');

  const hasActivePenalty = useMemo(() => {
    const done = new Set(todayRecord.completedQuestIds);
    return state.penaltyQuests.some((pq) => !done.has(pq.id));
  }, [state.penaltyQuests, todayRecord.completedQuestIds]);

  const pausedOnTravelCount = useMemo(
    () => state.quests.filter((q) => q.pauseOnTravel).length,
    [state.quests]
  );

  if (!state.onboarded) {
    return (
      <div className="mx-auto min-h-[100dvh] w-full max-w-[430px] shadow-[0_0_60px_rgba(0,0,0,0.9)]">
        <AwakeningFlow />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[#02050e]">
      {/* Mobile-first viewport container (fits 390x844 and scales up to 430px centered on desktop) */}
      <div
        className={`relative mx-auto flex min-h-[100dvh] w-full max-w-[430px] flex-col border-x border-cyan-500/15 shadow-[0_0_60px_rgba(0,0,0,0.9)] ${
          hasActivePenalty ? 'system-grid-penalty' : 'system-grid-bg'
        }`}
      >
        {/* Top System Brand Strip (respects top safe-area) */}
        <header className="sticky top-0 z-20 border-b border-cyan-500/20 bg-[#040a18]/88 px-4 pt-safe pb-2.5 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  hasActivePenalty
                    ? 'bg-red-500 shadow-[0_0_10px_#ef4444]'
                    : 'bg-cyan-400 shadow-[0_0_10px_#00d4ff]'
                } animate-pulse`}
              />
              <span className="font-display text-xs font-black tracking-[0.24em] text-cyan-200 glow-text-cyan uppercase">
                THE SYSTEM
              </span>
            </div>
            <span className="font-mono-tech text-[10px] tracking-[0.14em] text-slate-400 uppercase">
              LIFE RESET · 66 GÜN
            </span>
          </div>
        </header>

        {/* Scrollable Screen Content */}
        <main className="flex-1 overflow-y-auto px-3.5 pt-3.5">
          {activeTab === 'quests' && <QuestsScreen />}
          {activeTab === 'map' && <Map66Screen />}
          {activeTab === 'ai' && <SystemAIScreen />}
          {activeTab === 'status' && <StatusScreen />}
        </main>

        {/* Bottom 4-Tab Holographic Navigation */}
        <BottomNav
          activeTab={activeTab}
          onChange={setActiveTab}
          hasFreeStats={state.profile.freeStatPoints > 0}
          hasActivePenalty={hasActivePenalty}
        />

        {/* Global Solo Leveling Holographic Modal */}
        <SystemModal notification={activeNotification} onDismiss={dismissNotification} />

        {/* Travel Mode (Seyahat Protokolü) Activation Modal */}
        <TravelModeModal
          open={travelModalOpen}
          pausedQuestCount={pausedOnTravelCount}
          onClose={closeTravelModal}
          onConfirm={enableTravelMode}
        />
      </div>
    </div>
  );
};

export function App() {
  return (
    <SystemProvider>
      <MainAppShell />
    </SystemProvider>
  );
}

export default App;
