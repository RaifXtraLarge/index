/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { AxisCodexView } from './components/AxisCodexView';
import { CelestialThreshold } from './components/CelestialThreshold';
import { JudoChatPanel } from './components/JudoChatPanel';
import { ObservatoryStage, type RevealStage } from './components/ObservatoryStage';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { TopNav, type ObservatoryTab } from './components/TopNav';
import type { ChatMessage, ThirdAxisTheory } from './types/axis';
import { fetchJsonSafe } from './utils/safeFetchJson';
import { spaceAudio } from './utils/spaceAudio';

const STORAGE_KEY = 'third-axis-observatory-archive-v1';

const INITIAL_JUDO_GREETING: ChatMessage = {
  id: 'judo-welcome',
  role: 'judo',
  kind: 'text',
  content:
    'I am Judo, cartographer of the third axis. Submit only the names of two opposing options—such as Left and Right, Up and Down, or Hot and Cold—and I will reveal the orthogonal dimension and present its documentary briefing.',
  timestamp: Date.now(),
};

export default function App() {
  const [entered, setEntered] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    }
    return false;
  });

  const [activeTab, setActiveTab] = useState<ObservatoryTab>('observatory');
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_JUDO_GREETING]);
  const [pendingDyad, setPendingDyad] = useState<{ optionA: string; optionB: string } | null>(
    null
  );
  const [activeTheory, setActiveTheory] = useState<ThirdAxisTheory | null>(null);
  const [revealStage, setRevealStage] = useState<RevealStage>('idle');
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [isChatting, setIsChatting] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const [savedTheories, setSavedTheories] = useState<ThirdAxisTheory[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const binaryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedTheories.slice(0, 24)));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedTheories]);

  useEffect(() => {
    return () => {
      if (binaryTimerRef.current) {
        window.clearTimeout(binaryTimerRef.current);
      }
    };
  }, []);

  const handleSubmitDyad = async (optionA: string, optionB: string) => {
    if (isDiscovering) return;

    if (binaryTimerRef.current) {
      window.clearTimeout(binaryTimerRef.current);
    }

    setActiveTab('observatory');
    setPendingDyad({ optionA, optionB });
    setRevealStage('binary_only');
    setIsDiscovering(true);
    spaceAudio.unlock();
    spaceAudio.playBinaryEngage();

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      kind: 'dyad',
      content: `${optionA} / ${optionB}`,
      dyad: { optionA, optionB },
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);

    const binaryStart = Date.now();
    const excludeNames = Array.from(
      new Set(
        savedTheories
          .filter(
            (t) =>
              !(
                (t.optionA.toLowerCase() === optionA.toLowerCase() &&
                  t.optionB.toLowerCase() === optionB.toLowerCase()) ||
                (t.optionA.toLowerCase() === optionB.toLowerCase() &&
                  t.optionB.toLowerCase() === optionA.toLowerCase())
              )
          )
          .map((t) => t.thirdOption)
      )
    );

    try {
      const { ok, data } = await fetchJsonSafe<{ theory?: ThirdAxisTheory; error?: string }>(
        '/api/judo/discover',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ optionA, optionB, excludeNames }),
        }
      );

      if (!ok || !data.theory) {
        throw new Error(data.error || 'Judo could not resolve this binary pair.');
      }

      const theory: ThirdAxisTheory = data.theory;

      // Ensure Phase 1 (the two options appearing alone first) is visibly experienced for at least 1800ms
      const elapsedMs = Date.now() - binaryStart;
      const waitMs = Math.max(0, 1800 - elapsedMs);

      const revealVideo = () => {
        setActiveTheory(theory);
        setPendingDyad(null);
        setRevealStage('video_intro');
        setIsDiscovering(false);

        setSavedTheories((prev) => [
          theory,
          ...prev.filter(
            (t) =>
              !(
                t.optionA.toLowerCase() === theory.optionA.toLowerCase() &&
                t.optionB.toLowerCase() === theory.optionB.toLowerCase()
              )
          ),
        ]);

        const discoveryMsg: ChatMessage = {
          id: `judo-${Date.now()}`,
          role: 'judo',
          kind: 'discovery',
          content: theory.dimensionalTagline,
          theory,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, discoveryMsg]);
      };

      if (waitMs > 0) {
        binaryTimerRef.current = window.setTimeout(revealVideo, waitMs);
      } else {
        revealVideo();
      }
    } catch (err) {
      setIsDiscovering(false);
      setPendingDyad(null);
      setRevealStage(activeTheory ? 'video_intro' : 'idle');

      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'judo',
        kind: 'error',
        content: err instanceof Error ? err.message : 'Transmission interrupted.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  };

  const handleSendFollowUp = async (question: string) => {
    if (!activeTheory || isChatting) return;

    const userMsg: ChatMessage = {
      id: `user-q-${Date.now()}`,
      role: 'user',
      kind: 'text',
      content: question,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsChatting(true);

    try {
      const history = messages
        .filter((m) => m.kind === 'text' || m.kind === 'discovery')
        .slice(-8)
        .map((m) => ({
          role: m.role === 'user' ? ('user' as const) : ('model' as const),
          text: m.content,
        }));

      const { ok, data } = await fetchJsonSafe<{ reply?: string; error?: string }>(
        '/api/judo/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            theory: activeTheory,
            history,
            message: question,
          }),
        }
      );
      if (!ok || !data.reply) {
        throw new Error(data.error || 'Judo could not reply.');
      }

      const replyMsg: ChatMessage = {
        id: `judo-a-${Date.now()}`,
        role: 'judo',
        kind: 'text',
        content: data.reply,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `err-q-${Date.now()}`,
        role: 'judo',
        kind: 'error',
        content: err instanceof Error ? err.message : 'Transmission failed.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsChatting(false);
    }
  };

  const handleLoadSavedTheory = (theory: ThirdAxisTheory) => {
    setActiveTab('observatory');
    setPendingDyad({ optionA: theory.optionA, optionB: theory.optionB });
    setRevealStage('binary_only');
    if (binaryTimerRef.current) {
      window.clearTimeout(binaryTimerRef.current);
    }
    binaryTimerRef.current = window.setTimeout(() => {
      setPendingDyad(null);
      setActiveTheory(theory);
      setRevealStage('video_intro');
    }, 1500);
  };

  const handleNewDyad = () => {
    setActiveTab('observatory');
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div
      data-state={entered ? 'observatory' : 'welcome'}
      className="relative min-h-screen bg-[#05070E] text-slate-100"
    >
      <StarfieldCanvas />

      {!entered ? (
        <CelestialThreshold
          onEnter={() => {
            spaceAudio.unlock();
            spaceAudio.playThresholdEnter();
            setEntered(true);
          }}
        />
      ) : (
        <div className="relative z-10 flex min-h-screen flex-col">
          <TopNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onNewDyad={handleNewDyad}
            onReturnWelcome={() => setEntered(false)}
            archiveCount={savedTheories.length}
          />

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:py-8">
            {activeTab === 'observatory' ? (
              <div className="grid items-start gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <JudoChatPanel
                    messages={messages}
                    activeTheory={activeTheory}
                    isDiscovering={isDiscovering}
                    isChatting={isChatting}
                    onSubmitDyad={handleSubmitDyad}
                    onSendFollowUp={handleSendFollowUp}
                    focusTrigger={focusTrigger}
                  />
                </div>

                <div className="lg:col-span-7">
                  <ObservatoryStage
                    pendingDyad={pendingDyad}
                    activeTheory={activeTheory}
                    revealStage={revealStage}
                    isDiscovering={isDiscovering}
                  />
                </div>
              </div>
            ) : (
              <AxisCodexView
                savedTheories={savedTheories}
                onLoadSavedTheory={handleLoadSavedTheory}
                onSummonPair={handleSubmitDyad}
              />
            )}
          </main>

          <footer className="border-t border-slate-800/70 bg-[#060912]/80 px-6 py-4 text-center text-xs text-slate-500">
            Third Axis Observatory · Guided by Judo · Orthogonal geometry beyond binary pairs
          </footer>
        </div>
      )}
    </div>
  );
}
