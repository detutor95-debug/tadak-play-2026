import React, { useState } from 'react';
import { Play, Trophy, Heart, Sparkles } from 'lucide-react';
import { DIFFICULTY_INFO } from '../data/wordBanks';
import { Difficulty, GameId, GameResult, GradeGroup } from '../types';
import { GameResultModal } from './games/GameResultModal';
import { RocketLaunchGame } from './games/RocketLaunchGame';
import { SnowballBattleGame } from './games/SnowballBattleGame';
import { TowerSmashGame } from './games/TowerSmashGame';
import { TugOfWarGame } from './games/TugOfWarGame';
import { WordDefenseGame } from './games/WordDefenseGame';

interface GamesHubProps {
  gradeGroup: GradeGroup;
  totalGameScore: number;
  gamesWon: number;
  soundEnabled: boolean;
  onGameComplete: (params: {
    earnedScore: number;
    won: boolean;
    cpm: number;
    accuracy: number;
    gradeGroup: GradeGroup;
  }) => void;
}

interface GameCatalogItem {
  id: GameId;
  numberLabel: string;
  title: string;
  summary: string;
  image?: string;
  rulesByDiff: Record<Difficulty, string>;
}

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'word_defense',
    numberLabel: '01',
    title: '단어 디펜스',
    summary: '하늘에서 떨어지는 낱말들이 마을 방어막에 닿기 전에 입력해서 막아내요!',
    image: '/src/assets/images/game_word_defense_1796351749184.jpg',
    rulesByDiff: {
      beginner: '낙하 15초 · 최대 1~2개 · 간격 1초',
      intermediate: '낙하 13초 · 최대 2개 · 오타 시 하트 -1',
      advanced: '낙하 8초 · 최대 3개 · 오타 시 하트 -1',
    },
  },
  {
    id: 'rocket_launch',
    numberLabel: '02',
    title: '로켓 발사',
    summary: '제한 시간 안에 목표 글자 수만큼 낱말을 입력해 로켓을 우주로 쏘아 올려요!',
    image: '/src/assets/images/game_rocket_launch_1796351749228.jpg',
    rulesByDiff: {
      beginner: '70초 · 목표 12글자 · 오타 페널티 없음',
      intermediate: '60초 · 목표 20글자 · 오타 시 하트 -1',
      advanced: '45초 · 목표 30글자 · 오타 시 연료 감소',
    },
  },
  {
    id: 'tug_of_war',
    numberLabel: '03',
    title: '줄다리기',
    summary: '상대 팀보다 더 빠르고 정확하게 낱말을 입력해 깃발을 우리 쪽으로 당겨요!',
    rulesByDiff: {
      beginner: '상대 AI 분당 30타 · 오타 하트 차감 없음',
      intermediate: '상대 AI 분당 70타 · 오타 시 하트 -1',
      advanced: '상대 AI 분당 130타 · 오타 시 하트 -1',
    },
  },
  {
    id: 'snowball_battle',
    numberLabel: '04',
    title: '눈싸움 대결',
    summary: '눈사람 대장이 던진 포물선 눈덩이를 격추하고 반사 눈덩이로 되받아쳐요!',
    image: '/src/assets/images/game_snowball_battle_1796351749037.jpg',
    rulesByDiff: {
      beginner: '비행 14초 · 최대 1개 · 대기 3초 · 체력 5칸',
      intermediate: '비행 9초 · 최대 1개 · 체력 7칸',
      advanced: '비행 6초 · 최대 2개 · 체력 10칸',
    },
  },
  {
    id: 'tower_smash',
    numberLabel: '05',
    title: '탑 무너뜨리기',
    summary: '높이 쌓인 블록 탑의 맨 아래층 낱말을 입력해 한 층씩 시원하게 무너뜨려요!',
    image: '/src/assets/images/game_tower_smash_1796351748915.jpg',
    rulesByDiff: {
      beginner: '10층 · 제한 시간 70초',
      intermediate: '14층 · 제한 시간 60초',
      advanced: '18층 · 50초 · 오타 시 2초 감소',
    },
  },
];

export const GamesHub: React.FC<GamesHubProps> = ({
  gradeGroup,
  totalGameScore,
  gamesWon,
  soundEnabled,
  onGameComplete,
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('beginner');
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [gameRunKey, setGameRunKey] = useState(0);
  const [lastResult, setLastResult] = useState<{
    result: GameResult;
    prevTotal: number;
  } | null>(null);

  const handleStartGame = (gameId: GameId) => {
    setLastResult(null);
    setActiveGame(gameId);
    setGameRunKey((k) => k + 1);
  };

  const handleFinishGame = (result: GameResult) => {
    const prevTotal = totalGameScore;
    onGameComplete({
      earnedScore: result.finalScore,
      won: result.won,
      cpm: result.cpm,
      accuracy: result.accuracy,
      gradeGroup,
    });
    setLastResult({ result, prevTotal });
  };

  const activeGameMeta = GAME_CATALOG.find((g) => g.id === activeGame);

  if (activeGame) {
    return (
      <div>
        {activeGame === 'word_defense' && (
          <WordDefenseGame
            key={gameRunKey}
            gradeGroup={gradeGroup}
            difficulty={selectedDifficulty}
            soundEnabled={soundEnabled}
            onFinish={handleFinishGame}
            onExit={() => {
              setLastResult(null);
              setActiveGame(null);
            }}
          />
        )}
        {activeGame === 'rocket_launch' && (
          <RocketLaunchGame
            key={gameRunKey}
            gradeGroup={gradeGroup}
            difficulty={selectedDifficulty}
            soundEnabled={soundEnabled}
            onFinish={handleFinishGame}
            onExit={() => {
              setLastResult(null);
              setActiveGame(null);
            }}
          />
        )}
        {activeGame === 'tug_of_war' && (
          <TugOfWarGame
            key={gameRunKey}
            gradeGroup={gradeGroup}
            difficulty={selectedDifficulty}
            soundEnabled={soundEnabled}
            onFinish={handleFinishGame}
            onExit={() => {
              setLastResult(null);
              setActiveGame(null);
            }}
          />
        )}
        {activeGame === 'snowball_battle' && (
          <SnowballBattleGame
            key={gameRunKey}
            gradeGroup={gradeGroup}
            difficulty={selectedDifficulty}
            soundEnabled={soundEnabled}
            onFinish={handleFinishGame}
            onExit={() => {
              setLastResult(null);
              setActiveGame(null);
            }}
          />
        )}
        {activeGame === 'tower_smash' && (
          <TowerSmashGame
            key={gameRunKey}
            gradeGroup={gradeGroup}
            difficulty={selectedDifficulty}
            soundEnabled={soundEnabled}
            onFinish={handleFinishGame}
            onExit={() => {
              setLastResult(null);
              setActiveGame(null);
            }}
          />
        )}

        {lastResult && activeGameMeta && (
          <GameResultModal
            gameTitle={activeGameMeta.title}
            result={lastResult.result}
            previousTotalScore={lastResult.prevTotal}
            onReplay={() => handleStartGame(activeGame)}
            onExit={() => {
              setLastResult(null);
              setActiveGame(null);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 누적 점수 + 난이도 선택 배너 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <div>
            <h2 className="font-display text-2xl text-slate-900 mb-1">
              타자 게임 5종 · 난이도를 먼저 골라 보세요
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              {DIFFICULTY_INFO[selectedDifficulty].heartRule}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((diff) => {
              const info = DIFFICULTY_INFO[diff];
              const isSelected = selectedDifficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`rounded-xl border-2 p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm">{info.shortLabel}</span>
                    {isSelected && (
                      <span className="text-xs font-bold text-blue-700">선택됨</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 leading-snug">
                    {diff === 'beginner'
                      ? '가운데 자판 전용'
                      : diff === 'intermediate'
                        ? '가운데 + 윗줄 자판'
                        : '전체 자판 (쌍자음 포함)'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 총 누적 게임 점수 카드 */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-6 lg:col-span-4 tabular-nums">
          <div className="flex items-center justify-between text-amber-900">
            <span className="text-sm font-bold">오늘의 총 누적 게임 점수</span>
            <Trophy className="h-5 w-5 text-amber-600" />
          </div>
          <div className="my-2">
            <div className="font-mono text-4xl font-extrabold text-amber-800">
              {totalGameScore.toLocaleString()}점
            </div>
            <p className="mt-1 text-xs text-amber-800/80">
              게임을 여러 번 할 때마다 점수가 계속 더해져요! (승리 {gamesWon}회)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-amber-900">
            <Heart className="h-3.5 w-3.5 text-rose-600" />
            <span>기본 생명: 하트 5개</span>
            <span aria-hidden="true">·</span>
            <Sparkles className="h-3.5 w-3.5 text-amber-700" />
            <span>배율 {DIFFICULTY_INFO[selectedDifficulty].multiplier.toFixed(1)}배</span>
          </div>
        </div>
      </div>

      {/* 5종 게임 카드 그리드 */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {GAME_CATALOG.map((game) => (
          <div
            key={game.id}
            className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
          >
            <div>
              {/* 아트워크 이미지 또는 커스텀 SVG */}
              <div className="relative h-44 w-full overflow-hidden bg-sky-50 border-b border-slate-100">
                {game.image ? (
                  <img
                    src={game.image}
                    alt={`${game.title} 일러스트`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  /* ③ 줄다리기 커스텀 SVG 일러스트 */
                  <svg
                    viewBox="0 0 400 220"
                    className="h-full w-full bg-gradient-to-b from-sky-100 to-emerald-100"
                    aria-label="줄다리기 일러스트"
                  >
                    <circle cx="330" cy="48" r="24" fill="#FDE047" />
                    <path d="M0 170 Q200 150 400 170 L400 220 L0 220 Z" fill="#86EFAC" />
                    {/* 밧줄 */}
                    <line x1="70" y1="142" x2="330" y2="142" stroke="#92400E" strokeWidth="8" strokeLinecap="round" />
                    {/* 중앙 리본 */}
                    <polygon points="200,142 190,165 210,165" fill="#EF4444" />
                    {/* 왼쪽 선수 */}
                    <circle cx="95" cy="112" r="18" fill="#FDE68A" stroke="#1E293B" strokeWidth="3" />
                    <rect x="78" y="130" width="34" height="38" rx="10" fill="#2563EB" />
                    {/* 오른쪽 선수 */}
                    <circle cx="305" cy="112" r="18" fill="#E2E8F0" stroke="#1E293B" strokeWidth="3" />
                    <rect x="288" y="130" width="34" height="38" rx="10" fill="#E11D48" />
                  </svg>
                )}
              </div>

              <div className="p-5">
                <div className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="font-mono font-bold text-blue-700">{game.numberLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{game.rulesByDiff[selectedDifficulty]}</span>
                </div>
                <h3 className="font-display text-2xl text-slate-900 mb-2">
                  {game.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {game.summary}
                </p>
              </div>
            </div>

            <div className="px-5 pb-5">
              <button
                type="button"
                onClick={() => handleStartGame(game.id)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-600 whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{DIFFICULTY_INFO[selectedDifficulty].shortLabel}로 게임 시작</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
