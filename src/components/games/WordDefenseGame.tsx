import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Shield, ArrowLeft } from 'lucide-react';
import { DIFFICULTY_INFO, getWordPool } from '../../data/wordBanks';
import { Difficulty, GameResult, GradeGroup } from '../../types';
import {
  buildNonRepeatingSequence,
  calculateCpm,
  countKeystrokes,
  getDifficultyMultiplier,
} from '../../utils/hangul';
import { soundFx } from '../../utils/sound';
import { ImeTypingInput } from '../ImeTypingInput';

interface WordDefenseGameProps {
  gradeGroup: GradeGroup;
  difficulty: Difficulty;
  soundEnabled: boolean;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

interface FallingWord {
  id: number;
  text: string;
  xPercent: number;
  yPercent: number;
  createdAt: number;
}

const DEFENSE_CONFIG: Record<
  Difficulty,
  { fallDurationMs: number; maxConcurrent: number; spawnIntervalMs: number; targetClear: number }
> = {
  beginner: { fallDurationMs: 15000, maxConcurrent: 2, spawnIntervalMs: 1000, targetClear: 18 },
  intermediate: { fallDurationMs: 13000, maxConcurrent: 2, spawnIntervalMs: 1300, targetClear: 22 },
  advanced: { fallDurationMs: 8000, maxConcurrent: 3, spawnIntervalMs: 1100, targetClear: 25 },
};

const MAX_HEARTS = 5;

export const WordDefenseGame: React.FC<WordDefenseGameProps> = ({
  gradeGroup,
  difficulty,
  soundEnabled,
  onFinish,
  onExit,
}) => {
  const cfg = DEFENSE_CONFIG[difficulty];
  const multiplier = getDifficultyMultiplier(difficulty);

  const [words, setWords] = useState<FallingWord[]>([]);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [cleared, setCleared] = useState(0);
  const [baseScore, setBaseScore] = useState(0);
  const [feedback, setFeedback] = useState('하늘에서 내려오는 낱말을 입력해 방어막을 지켜요!');
  const [isEnded, setIsEnded] = useState(false);

  const stateRef = useRef({
    words: [] as FallingWord[],
    hearts: MAX_HEARTS,
    cleared: 0,
    baseScore: 0,
    correctCount: 0,
    wrongCount: 0,
    keystrokes: 0,
    startTime: Date.now(),
    lastSpawn: 0,
    nextId: 1,
    finished: false,
    wordDeck: buildNonRepeatingSequence(getWordPool(gradeGroup, difficulty), 100),
    deckIdx: 0,
  });

  const finishGame = useCallback(
    (won: boolean, reason: string) => {
      const s = stateRef.current;
      if (s.finished) return;
      s.finished = true;
      setIsEnded(true);

      const elapsed = Math.max(1000, Date.now() - s.startTime);
      const totalTries = s.correctCount + s.wrongCount;
      const accuracy = totalTries === 0 ? 100 : Math.round((s.correctCount / totalTries) * 100);
      const cpm = calculateCpm(s.keystrokes, elapsed);
      const heartBonus = won ? s.hearts * 40 : 0;
      const totalBase = s.baseScore + heartBonus;
      const finalScore = Math.round(totalBase * multiplier);

      if (won) soundFx.fanfare(soundEnabled);
      else soundFx.typo(soundEnabled);

      onFinish({
        won,
        baseScore: totalBase,
        multiplier,
        finalScore,
        accuracy,
        cpm,
        reason,
        heartsLeft: s.hearts,
        detailLabel: `방어 성공 ${s.cleared}개`,
      });
    },
    [multiplier, onFinish, soundEnabled]
  );

  // 게임 루프
  useEffect(() => {
    const s = stateRef.current;
    s.lastSpawn = Date.now() - cfg.spawnIntervalMs; // 첫 단어 즉시 생성

    const interval = window.setInterval(() => {
      if (s.finished) return;
      const now = Date.now();

      // 위치 업데이트 & 바닥 도달 체크
      let lostHearts = 0;
      const surviving: FallingWord[] = [];
      for (const w of s.words) {
        const progress = (now - w.createdAt) / cfg.fallDurationMs;
        if (progress >= 1) {
          lostHearts += 1;
        } else {
          surviving.push({ ...w, yPercent: Math.min(96, progress * 88) });
        }
      }

      if (lostHearts > 0) {
        s.hearts = Math.max(0, s.hearts - lostHearts);
        soundFx.typo(soundEnabled);
        setHearts(s.hearts);
        setFeedback('앗! 낱말이 방어막 바닥에 닿아 하트가 줄었어요!');
        if (s.hearts <= 0) {
          s.words = [];
          setWords([]);
          finishGame(false, '모든 하트를 잃어 방어막이 멈췄어요.');
          return;
        }
      }

      // 새 단어 스폰
      if (
        surviving.length < cfg.maxConcurrent &&
        now - s.lastSpawn >= cfg.spawnIntervalMs
      ) {
        // 초급은 최대 1~2개로 유지: 1개 또는 가끔 2개
        const nextWordText = s.wordDeck[s.deckIdx % s.wordDeck.length];
        s.deckIdx += 1;
        const laneOptions = [16, 38, 62, 82];
        const usedLanes = surviving.map((sw) => sw.xPercent);
        const freeLanes = laneOptions.filter((lx) =>
          usedLanes.every((ux) => Math.abs(ux - lx) > 15)
        );
        const chosenX =
          freeLanes.length > 0
            ? freeLanes[Math.floor(Math.random() * freeLanes.length)]
            : 20 + Math.random() * 60;

        surviving.push({
          id: s.nextId++,
          text: nextWordText,
          xPercent: chosenX,
          yPercent: 2,
          createdAt: now,
        });
        s.lastSpawn = now;
      }

      s.words = surviving;
      setWords(surviving);
    }, 50);

    return () => window.clearInterval(interval);
  }, [cfg, finishGame, soundEnabled]);

  const handleSubmit = (value: string) => {
    const s = stateRef.current;
    if (s.finished) return;

    // 가장 아래쪽에 가까운 일치 단어 우선 격추
    const matchIdx = s.words
      .map((w, idx) => ({ w, idx }))
      .filter((item) => item.w.text === value)
      .sort((a, b) => b.w.yPercent - a.w.yPercent)[0]?.idx;

    if (matchIdx !== undefined) {
      const target = s.words[matchIdx];
      s.words = s.words.filter((_, i) => i !== matchIdx);
      s.correctCount += 1;
      s.cleared += 1;
      s.keystrokes += countKeystrokes(target.text) + 1;
      s.baseScore += 50;

      soundFx.smash(soundEnabled);
      setWords(s.words);
      setCleared(s.cleared);
      setBaseScore(s.baseScore);
      setFeedback(`"${target.text}" 방어 성공! (+50점)`);

      if (s.cleared >= cfg.targetClear) {
        finishGame(true, `목표 ${cfg.targetClear}개 낱말을 모두 막아냈어요!`);
      }
    } else {
      s.wrongCount += 1;
      soundFx.typo(soundEnabled);
      if (difficulty === 'beginner') {
        setFeedback(`"${value}"는 화면에 없는 낱말이에요. (초급은 오타 시 하트가 줄지 않아요!)`);
      } else {
        s.hearts = Math.max(0, s.hearts - 1);
        setHearts(s.hearts);
        setFeedback(`"${value}" 오타! 하트 1개가 줄어들었어요.`);
        if (s.hearts <= 0) {
          finishGame(false, '하트가 모두 소진되었어요.');
        }
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* HUD 바 */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 tabular-nums">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>나가기</span>
          </button>
          <span className="font-bold text-slate-900">
            ① 단어 디펜스 · {DIFFICULTY_INFO[difficulty].shortLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm font-bold">
          <div className="flex items-center gap-1.5 text-rose-600">
            <Heart className="h-4 w-4 fill-rose-500" />
            <span>남은 하트: {hearts}개</span>
          </div>
          <div className="text-blue-700">
            방어: <span className="font-mono">{cleared} / {cfg.targetClear}</span>
          </div>
          <div className="text-amber-700">
            현재 점수: <span className="font-mono">{Math.round(baseScore * multiplier)}점</span>
          </div>
        </div>
      </div>

      {/* 게임 무대 */}
      <div className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-50">
        {/* 배경 장식 구름 */}
        <div className="pointer-events-none absolute top-6 left-10 h-10 w-28 rounded-full bg-white/70" />
        <div className="pointer-events-none absolute top-14 right-16 h-12 w-36 rounded-full bg-white/60" />

        {/* 떨어지는 낱말 */}
        {words.map((w) => (
          <div
            key={w.id}
            style={{
              left: `${w.xPercent}%`,
              top: `${w.yPercent}%`,
              transform: 'translate(-50%, 0)',
            }}
            className={`absolute rounded-xl border-2 px-4 py-2 text-lg font-extrabold shadow-sm transition-colors ${
              w.yPercent > 65
                ? 'border-rose-500 bg-rose-50 text-rose-900'
                : 'border-blue-500 bg-white text-slate-900'
            }`}
          >
            {w.text}
          </div>
        ))}

        {/* 하단 방어막 바닥 */}
        <div className="absolute inset-x-0 bottom-0 flex h-12 items-center justify-center border-t-2 border-blue-400 bg-blue-600/15 text-xs font-bold text-blue-900">
          <Shield className="mr-1.5 h-4 w-4 text-blue-700" />
          <span>마을 보호 방어막 · 낱말이 여기에 닿기 전에 입력해 주세요!</span>
        </div>
      </div>

      {/* 입력 영역 */}
      <div className="mx-auto max-w-xl space-y-2 text-center">
        <ImeTypingInput
          disabled={isEnded}
          onSubmit={handleSubmit}
          placeholder="내려오는 낱말을 입력하고 스페이스바 또는 엔터를 누르세요"
        />
        <p className="text-sm font-medium text-slate-600">{feedback}</p>
      </div>
    </div>
  );
};
