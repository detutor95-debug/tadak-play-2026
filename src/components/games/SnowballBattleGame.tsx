import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Snowflake } from 'lucide-react';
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

interface SnowballBattleGameProps {
  gradeGroup: GradeGroup;
  difficulty: Difficulty;
  soundEnabled: boolean;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

interface IncomingSnowball {
  id: number;
  text: string;
  createdAt: number;
  progress: number; // 0 (눈사람) -> 1 (학생)
}

interface ReflectedSnowball {
  id: number;
  startX: number;
  startBottom: number;
  createdAt: number;
  progress: number; // 0 -> 1 (눈사람 타격)
}

const SNOW_CONFIG: Record<
  Difficulty,
  { flightMs: number; maxConcurrent: number; waitAfterClearMs: number; bossMaxHp: number }
> = {
  beginner: { flightMs: 14000, maxConcurrent: 1, waitAfterClearMs: 3000, bossMaxHp: 5 },
  intermediate: { flightMs: 9000, maxConcurrent: 1, waitAfterClearMs: 1600, bossMaxHp: 7 },
  advanced: { flightMs: 6000, maxConcurrent: 2, waitAfterClearMs: 1100, bossMaxHp: 10 },
};

const MAX_HEARTS = 5;

export const SnowballBattleGame: React.FC<SnowballBattleGameProps> = ({
  gradeGroup,
  difficulty,
  soundEnabled,
  onFinish,
  onExit,
}) => {
  const cfg = SNOW_CONFIG[difficulty];
  const multiplier = getDifficultyMultiplier(difficulty);

  const [incoming, setIncoming] = useState<IncomingSnowball[]>([]);
  const [reflected, setReflected] = useState<ReflectedSnowball[]>([]);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [bossHp, setBossHp] = useState(cfg.bossMaxHp);
  const [baseScore, setBaseScore] = useState(0);
  const [bossHitFlash, setBossHitFlash] = useState(false);
  const [studentHitFlash, setStudentHitFlash] = useState(false);
  const [feedback, setFeedback] = useState(
    '눈사람 대장이 큰 포물선으로 눈덩이를 던져요! 단어를 입력해 반사 공격하세요!'
  );
  const [isEnded, setIsEnded] = useState(false);

  const stateRef = useRef({
    incoming: [] as IncomingSnowball[],
    reflected: [] as ReflectedSnowball[],
    hearts: MAX_HEARTS,
    bossHp: cfg.bossMaxHp,
    baseScore: 0,
    correctCount: 0,
    wrongCount: 0,
    keystrokes: 0,
    startTime: Date.now(),
    nextSpawnAllowedAt: Date.now() + 400,
    nextId: 1,
    finished: false,
    deck: buildNonRepeatingSequence(getWordPool(gradeGroup, difficulty), 80),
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
      const bonus = won ? 200 + s.hearts * 40 : 0;
      const totalBase = s.baseScore + bonus;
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
        detailLabel: `눈사람 대장 체력 ${s.bossHp}/${cfg.bossMaxHp}`,
      });
    },
    [cfg.bossMaxHp, multiplier, onFinish, soundEnabled]
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      const s = stateRef.current;
      if (s.finished) return;
      const now = Date.now();

      // 1. 날아오는 눈덩이 업데이트
      let studentHits = 0;
      const nextIncoming: IncomingSnowball[] = [];
      for (const ball of s.incoming) {
        const p = (now - ball.createdAt) / cfg.flightMs;
        if (p >= 1) {
          studentHits += 1;
        } else {
          nextIncoming.push({ ...ball, progress: p });
        }
      }

      if (studentHits > 0) {
        s.hearts = Math.max(0, s.hearts - studentHits);
        setHearts(s.hearts);
        setStudentHitFlash(true);
        window.setTimeout(() => setStudentHitFlash(false), 300);
        soundFx.typo(soundEnabled);
        setFeedback('앗! 눈덩이에 맞아서 하트 1개가 줄었어요!');

        if (s.hearts <= 0) {
          s.incoming = [];
          setIncoming([]);
          finishGame(false, '하트를 모두 잃어 눈싸움에서 졌어요.');
          return;
        }
        // 다음 투척 대기 시간 적용
        s.nextSpawnAllowedAt = Math.max(s.nextSpawnAllowedAt, now + cfg.waitAfterClearMs);
      }

      // 2. 반사 눈덩이 업데이트 (550ms 비행)
      const nextReflected: ReflectedSnowball[] = [];
      let bossHits = 0;
      for (const rBall of s.reflected) {
        const p = (now - rBall.createdAt) / 550;
        if (p >= 1) {
          bossHits += 1;
        } else {
          nextReflected.push({ ...rBall, progress: p });
        }
      }

      if (bossHits > 0) {
        s.bossHp = Math.max(0, s.bossHp - bossHits);
        setBossHp(s.bossHp);
        setBossHitFlash(true);
        window.setTimeout(() => setBossHitFlash(false), 260);
        soundFx.smash(soundEnabled);

        if (s.bossHp <= 0) {
          s.incoming = [];
          s.reflected = [];
          setIncoming([]);
          setReflected([]);
          finishGame(true, '반사 눈덩이로 눈사람 대장을 멋지게 이겼어요!');
          return;
        }
      }

      // 3. 새 눈덩이 투척 체크
      if (
        nextIncoming.length < cfg.maxConcurrent &&
        now >= s.nextSpawnAllowedAt
      ) {
        const text = s.deck[s.deckIdx % s.deck.length];
        s.deckIdx += 1;
        nextIncoming.push({
          id: s.nextId++,
          text,
          createdAt: now,
          progress: 0,
        });
        s.nextSpawnAllowedAt = now + cfg.waitAfterClearMs;
      }

      s.incoming = nextIncoming;
      s.reflected = nextReflected;
      setIncoming(nextIncoming);
      setReflected(nextReflected);
    }, 35);

    return () => window.clearInterval(interval);
  }, [cfg, finishGame, soundEnabled]);

  const handleSubmit = (value: string) => {
    const s = stateRef.current;
    if (s.finished) return;

    // 학생에게 가장 가까이 날아온 일치 눈덩이 격추
    const matchIdx = s.incoming
      .map((b, idx) => ({ b, idx }))
      .filter((item) => item.b.text === value)
      .sort((a, b) => b.b.progress - a.b.progress)[0]?.idx;

    if (matchIdx !== undefined) {
      const target = s.incoming[matchIdx];
      const curX = 88 - 76 * target.progress;
      const curBottom = 24 + 4 * target.progress * (1 - target.progress) * 56;

      s.incoming = s.incoming.filter((_, i) => i !== matchIdx);
      s.reflected.push({
        id: s.nextId++,
        startX: curX,
        startBottom: curBottom,
        createdAt: Date.now(),
        progress: 0,
      });

      s.correctCount += 1;
      s.keystrokes += countKeystrokes(target.text) + 1;
      s.baseScore += 70;
      s.nextSpawnAllowedAt = Date.now() + cfg.waitAfterClearMs;

      soundFx.correct(soundEnabled);
      setIncoming(s.incoming);
      setReflected([...s.reflected]);
      setBaseScore(s.baseScore);
      setFeedback(`"${target.text}" 격추 성공! 반사 눈덩이가 눈사람 대장에게 날아가요!`);
    } else {
      s.wrongCount += 1;
      soundFx.typo(soundEnabled);
      if (difficulty === 'beginner') {
        setFeedback(`"${value}"는 날아오는 눈덩이에 없어요. (초급은 오타 시 하트 차감 없음!)`);
      } else {
        s.hearts = Math.max(0, s.hearts - 1);
        setHearts(s.hearts);
        setFeedback(`"${value}" 오타! 하트 1개가 줄었어요.`);
        if (s.hearts <= 0) {
          finishGame(false, '하트가 모두 소진되었어요.');
        }
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* HUD */}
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
            ④ 눈싸움 대결 · {DIFFICULTY_INFO[difficulty].shortLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm font-bold">
          <div className="flex items-center gap-1.5 text-rose-600">
            <Heart className="h-4 w-4 fill-rose-500" />
            <span>내 하트: {hearts}개</span>
          </div>
          <div className="flex items-center gap-1.5 text-sky-700">
            <Snowflake className="h-4 w-4" />
            <span>눈사람 체력: {bossHp} / {cfg.bossMaxHp}칸</span>
          </div>
          <div className="text-amber-700">
            점수: <span className="font-mono">{Math.round(baseScore * multiplier)}점</span>
          </div>
        </div>
      </div>

      {/* 눈싸움 아레나: 학생(왼쪽 끝) vs 눈사람 대장(오른쪽 끝) */}
      <div className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-200 via-sky-100 to-white">
        {/* 눈사람 대장 체력 바 (상단 우측) */}
        <div className="absolute top-4 right-5 z-10 w-52 rounded-xl border border-sky-200 bg-white/90 p-2.5">
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-800">
            <span>눈사람 대장 체력</span>
            <span className="font-mono tabular-nums">{bossHp} / {cfg.bossMaxHp}</span>
          </div>
          <div className="flex gap-1">
            {Array.from({ length: cfg.bossMaxHp }).map((_, i) => (
              <div
                key={i}
                className={`h-2.5 flex-1 rounded-xs transition-colors ${
                  i < bossHp ? 'bg-sky-600' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 날아오는 눈덩이 (큰 포물선 궤적) */}
        {incoming.map((ball) => {
          const x = 88 - 76 * ball.progress;
          const bottom = 24 + 4 * ball.progress * (1 - ball.progress) * 56;
          return (
            <div
              key={ball.id}
              style={{
                left: `${x}%`,
                bottom: `${bottom}%`,
                transform: 'translate(-50%, 50%)',
              }}
              className="absolute z-20 flex flex-col items-center"
            >
              <div
                className={`rounded-2xl border-2 px-4 py-2 text-lg font-extrabold shadow-md ${
                  ball.progress > 0.72
                    ? 'border-rose-500 bg-rose-50 text-rose-900'
                    : 'border-sky-500 bg-white text-slate-900'
                }`}
              >
                {ball.text}
              </div>
              <div className="mt-1 h-4 w-4 rounded-full border-2 border-sky-400 bg-white shadow-xs" />
            </div>
          );
        })}

        {/* 반사 눈덩이 */}
        {reflected.map((rBall) => {
          const p = rBall.progress;
          const x = rBall.startX + (90 - rBall.startX) * p;
          const bottom =
            rBall.startBottom + (28 - rBall.startBottom) * p + 4 * p * (1 - p) * 28;
          return (
            <div
              key={rBall.id}
              style={{
                left: `${x}%`,
                bottom: `${bottom}%`,
                transform: 'translate(-50%, 50%)',
              }}
              className="absolute z-20 h-7 w-7 rounded-full border-2 border-amber-500 bg-amber-300 shadow-md"
            />
          );
        })}

        {/* 왼쪽 끝: 학생 캐릭터 */}
        <div
          className={`absolute bottom-10 left-5 z-10 flex flex-col items-center transition-transform ${
            studentHitFlash ? 'animate-shake-soft' : ''
          }`}
        >
          <svg
            width="76"
            height="88"
            viewBox="0 0 76 88"
            aria-label="학생 캐릭터"
            className="drop-shadow-xs"
          >
            {/* 목도리와 몸통 */}
            <rect x="20" y="46" width="36" height="34" rx="12" fill="#2563EB" />
            <rect x="22" y="42" width="32" height="10" rx="5" fill="#F59E0B" />
            {/* 얼굴 */}
            <circle cx="38" cy="28" r="18" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
            {/* 털모자 */}
            <path d="M20 24 C20 10, 56 10, 56 24 Z" fill="#1D4ED8" />
            <circle cx="38" cy="10" r="5" fill="#FFFFFF" />
            {/* 눈 & 미소 */}
            <circle cx="32" cy="28" r="2.2" fill="#0F172A" />
            <circle cx="44" cy="28" r="2.2" fill="#0F172A" />
            <path d="M33 34 Q38 38 43 34" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="mt-1 rounded-md bg-blue-700 px-2.5 py-0.5 text-xs font-bold text-white">
            나 (학생)
          </span>
        </div>

        {/* 오른쪽 끝: 눈사람 대장 캐릭터 */}
        <div
          className={`absolute bottom-10 right-5 z-10 flex flex-col items-center transition-transform ${
            bossHitFlash ? 'animate-shake-soft' : ''
          }`}
        >
          <svg
            width="92"
            height="104"
            viewBox="0 0 92 104"
            aria-label="눈사람 대장"
            className="drop-shadow-xs"
          >
            {/* 아래 눈덩이 몸 */}
            <circle cx="46" cy="70" r="26" fill="#FFFFFF" stroke="#64748B" strokeWidth="2.5" />
            {/* 머리 */}
            <circle cx="46" cy="34" r="19" fill="#FFFFFF" stroke="#64748B" strokeWidth="2.5" />
            {/* 빨간 목도리 */}
            <rect x="28" y="48" width="36" height="9" rx="4.5" fill="#E11D48" />
            {/* 모자 */}
            <path d="M28 24 C28 9, 64 9, 64 24 Z" fill="#E11D48" />
            <circle cx="46" cy="9" r="5.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* 눈 & 당근 코 */}
            <circle cx="39" cy="31" r="2.5" fill="#0F172A" />
            <circle cx="53" cy="31" r="2.5" fill="#0F172A" />
            <polygon points="46,35 35,38 46,41" fill="#F97316" />
            {/* 단추 */}
            <circle cx="46" cy="66" r="2.8" fill="#334155" />
            <circle cx="46" cy="77" r="2.8" fill="#334155" />
          </svg>
          <span className="mt-1 rounded-md bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
            눈사람 대장
          </span>
        </div>

        {/* 눈밭 바닥 */}
        <div className="absolute inset-x-0 bottom-0 h-10 border-t border-sky-200 bg-white" />
      </div>

      {/* 입력 */}
      <div className="mx-auto max-w-xl space-y-2 text-center">
        <ImeTypingInput
          disabled={isEnded}
          onSubmit={handleSubmit}
          placeholder="날아오는 눈덩이 낱말을 입력하고 스페이스바 또는 엔터를 누르세요"
        />
        <p className="text-sm font-medium text-slate-600">{feedback}</p>
      </div>
    </div>
  );
};
