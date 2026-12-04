import { useState } from 'react';
import { Volume2, VolumeX, Award } from 'lucide-react';
import { CertificateSection } from './components/CertificateSection';
import { GamesHub } from './components/GamesHub';
import { GradeSelectionScreen } from './components/GradeSelectionScreen';
import { PracticeSection } from './components/PracticeSection';
import { GRADE_CONFIGS } from './data/wordBanks';
import { useSessionStore } from './hooks/useSessionStore';
import { MainTab } from './types';

export default function App() {
  const {
    state,
    celebrationPopup,
    dismissCelebration,
    setGradeGroup,
    toggleSound,
    updateStudentInfo,
    recordPracticeComplete,
    recordGameComplete,
  } = useSessionStore();

  const [activeTab, setActiveTab] = useState<MainTab>('practice');

  if (!state.gradeGroup) {
    return (
      <GradeSelectionScreen
        onSelectGrade={(grade) => {
          setGradeGroup(grade);
          setActiveTab('practice');
        }}
      />
    );
  }

  const gradeConfig = GRADE_CONFIGS[state.gradeGroup];

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones (Brand | Nav Links | 1 Primary Action) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('practice')}
            className="font-display text-xl sm:text-2xl tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            타닥타닥! 디지털 놀이터
          </button>

          {/* Zone 2: 3 main navigation tabs */}
          <nav
            aria-label="주요 메뉴"
            className="flex items-center gap-6 text-sm font-bold"
          >
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'practice'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              타자 연습
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('games')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'games'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              타자 게임 5종
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('certificate')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'certificate'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              오늘의 기록 및 인증서
            </button>
          </nav>

          {/* Zone 3: 1 primary action (학년 변경) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setGradeGroup(null)}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              학년 변경
            </button>
          </div>
        </div>
      </header>

      {/* 워크스페이스 컨텍스트 바 (현재 학년, 누적 점수, 소리 켜기/끄기) */}
      <div className="border-b border-slate-200 bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-2.5 text-xs sm:text-sm text-slate-600 tabular-nums">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-slate-900">{gradeConfig.label}</span>
            <span aria-hidden="true">·</span>
            <span>{gradeConfig.subtitle}</span>
            <span aria-hidden="true">·</span>
            <span>
              최고 타수 <strong className="font-mono text-blue-700">{state.bestCpm}타</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              총 누적 점수{' '}
              <strong className="font-mono text-amber-700">
                {state.totalGameScore.toLocaleString()}점
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={toggleSound}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
          >
            {state.soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                <span>효과음 켜짐</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                <span>효과음 꺼짐</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-7">
        {activeTab === 'practice' && (
          <PracticeSection
            gradeGroup={state.gradeGroup}
            soundEnabled={state.soundEnabled}
            onCompletePractice={recordPracticeComplete}
            onGoToGames={() => setActiveTab('games')}
          />
        )}

        {activeTab === 'games' && (
          <GamesHub
            gradeGroup={state.gradeGroup}
            totalGameScore={state.totalGameScore}
            gamesWon={state.gamesWon}
            soundEnabled={state.soundEnabled}
            onGameComplete={recordGameComplete}
          />
        )}

        {activeTab === 'certificate' && (
          <CertificateSection
            session={state}
            onUpdateStudentInfo={updateStudentInfo}
          />
        )}
      </main>

      {/* [빛의 속도] 및 [전설의 타자 마스터] 특별 축하 팝업 */}
      {celebrationPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="배지 달성 축하 안내"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-300 bg-white p-8 text-center shadow-xl animate-pop-in">
            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${
                celebrationPopup.isLegendary
                  ? 'bg-rose-100 text-rose-600'
                  : 'bg-amber-100 text-amber-600'
              }`}
            >
              <Award className="h-9 w-9" />
            </div>
            <p className="text-xs font-bold text-amber-700 mb-1">
              {celebrationPopup.isLegendary ? '특별 업적 달성!' : '배지 획득 축하!'}
            </p>
            <h3 className="font-display text-3xl text-slate-900 mb-2">
              {celebrationPopup.title}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 mb-6">
              {celebrationPopup.subtitle}
            </p>
            <button
              type="button"
              onClick={dismissCelebration}
              className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 transition-colors"
            >
              멋져요! 계속하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
