import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Rocket, Timer } from 'lucide-react';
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

interface RocketLaunchGameProps {
  gradeGroup: GradeGroup;
  difficulty: Difficulty;
  soundEnabled: boolean;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const ROCKET_CONFIG: Record<
  Difficulty,
  { timeLimitSec: number; targetChars: number; typoPenaltyChars: number }
> = {
  beginner: { timeLimitSec: 70, targetChars: 12, typoPenaltyChars: 0 },
  intermediate: { timeLimitSec: 60, targetChars: 20, typoPenaltyChars: 0 },
  advanced: { timeLimitSec: 45, targetChars: 30, typoPenaltyChars: 2 },
};

const MAX_HEARTS = 5;

export const RocketLaunchGame: React.FC<RocketLaunchGameProps> = ({
  gradeGroup,
  difficulty,
  soundEnabled,
  onFinish,
  onExit,
}) => {
  const cfg = ROCKET_CONFIG[difficulty];
  const multiplier = getDifficultyMultiplier(difficulty);

  const [deck] = useState(() =>
    buildNonRepeatingSequence(getWordPool(gradeGroup, difficulty), 60)
  );
  const [wordIdx, setWordIdx] = useState(0);
  const [fuelChars, setFuelChars] = useState(0);
  const [timeLeft, setTimeLeft] = useState(cfg.timeLimitSec);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [feedback, setFeedback] = useState('단어를 입력해 로켓 연료를 가득 채워 발사하세요!');
  const [isEnded, setIsEnded] = useState(false);

  const statsRef = useRef({
    fuelChars: 0,
    hearts: MAX_HEARTS,
    correctCount: 0,
    wrongCount: 0,
    keystrokes: 0,
    startTime: Date.now(),
    finished: false,
  });

  const finishGame = useCallback(
    (won: boolean, reason: string) => {
      const s = statsRef.current;
      if (s.finished) return;
      s.finished = true;
      setIsEnded(true);

      const elapsed = Math.max(1000, Date.now() - s.startTime);
      const totalTries = s.correctCount + s.wrongCount;
      const accuracy = totalTries === 0 ? 100 : Math.round((s.correctCount / totalTries) * 100);
      const cpm = calculateCpm(s.keystrokes, elapsed);
      const baseScore = s.fuelChars * 25 + (won ? 200 + s.hearts * 30 : 0);
      const finalScore = Math.round(baseScore * multiplier);

      if (won) soundFx.launch(soundEnabled);
      else soundFx.typo(soundEnabled);

      onFinish({
        won,
        baseScore,
        multiplier,
        finalScore,
        accuracy,
        cpm,
        reason,
        heartsLeft: s.hearts,
        detailLabel: `연료 ${s.fuelChars}/${cfg.targetChars}글자`,
      });
    },
    [cfg.targetChars, multiplier, onFinish, soundEnabled]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (statsRef.current.finished) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishGame(false, '제한 시간이 모두 끝났어요!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finishGame]);

  const currentWord = deck[wordIdx % deck.length];
  const progressPercent = Math.min(100, Math.round((fuelChars / cfg.targetChars) * 100));

  const handleSubmit = (value: string) => {
    const s = statsRef.current;
    if (s.finished) return;

    if (value === currentWord) {
      soundFx.correct(soundEnabled);
      s.correctCount += 1;
      s.keystrokes += countKeystrokes(currentWord) + 1;
      s.fuelChars = Math.min(cfg.targetChars, s.fuelChars + currentWord.length);
      setFuelChars(s.fuelChars);
      setWordIdx((i) => i + 1);
      setFeedback(`연료 +${currentWord.length}글자 충전! 로켓이 더 높이 올라갈 준비를 해요.`);

      if (s.fuelChars >= cfg.targetChars) {
        finishGame(true, `목표 ${cfg.targetChars}글자를 모두 채워 로켓이 우주로 날아갔어요!`);
      }
    } else {
      soundFx.typo(soundEnabled);
      s.wrongCount += 1;

      if (difficulty === 'beginner') {
        setFeedback('오타가 났지만 초급에서는 하트와 연료가 줄지 않아요. 다시 입력해 봐요!');
      } else {
        s.hearts = Math.max(0, s.hearts - 1);
        setHearts(s.hearts);
        if (cfg.typoPenaltyChars > 0) {
          s.fuelChars = Math.max(0, s.fuelChars - cfg.typoPenaltyChars);
          setFuelChars(s.fuelChars);
          setFeedback(
            `오타! 하트 1개와 연료 ${cfg.typoPenaltyChars}글자가 줄었어요.`
          );
        } else {
          setFeedback('오타! 하트 1개가 줄어들었어요.');
        }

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
            ② 로켓 발사 · {DIFFICULTY_INFO[difficulty].shortLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm font-bold">
          <div className="flex items-center gap-1.5 text-rose-600">
            <Heart className="h-4 w-4 fill-rose-500" />
            <span>남은 하트: {hearts}개</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-800">
            <Timer className="h-4 w-4 text-blue-600" />
            <span>남은 시간: {timeLeft}초</span>
          </div>
          <div className="text-blue-700">
            연료: <span className="font-mono">{fuelChars} / {cfg.targetChars}글자</span>
          </div>
        </div>
      </div>

      {/* 로켓 발사 무대 */}
      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-gradient-to-b from-indigo-950 via-blue-900 to-sky-700 p-6 text-white md:grid-cols-12">
        {/* 왼쪽: 우주 고도계 & 로켓 */}
        <div className="relative flex h-64 flex-col items-center justify-end overflow-hidden rounded-xl bg-slate-950/30 p-4 md:col-span-5">
          {/* 별 */}
          <div className="pointer-events-none absolute top-4 left-6 h-2 w-2 rounded-full bg-amber-200" />
          <div className="pointer-events-none absolute top-10 right-8 h-2.5 w-2.5 rounded-full bg-amber-300" />
          <div className="pointer-events-none absolute top-20 left-16 h-1.5 w-1.5 rounded-full bg-white" />

          {/* 목표 달/별 표시 */}
          <div className="absolute top-3 text-xs font-bold text-amber-300">
            우주 정거장 (100%)
          </div>

          {/* 상승하는 로켓 */}
          <div
            className="transition-transform duration-300 ease-out flex flex-col items-center"
            style={{
              transform: `translateY(-${Math.round(progressPercent * 1.45)}px)`,
            }}
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400 text-slate-900 shadow-lg">
              <Rocket className="h-9 w-9" />
            </div>
            {fuelChars > 0 && (
              <div className="mt-1 h-5 w-3 rounded-b-full bg-orange-400" />
            )}
          </div>

          {/* 발사대 */}
          <div className="mt-2 h-3 w-36 rounded-full bg-slate-300/30" />
        </div>

        {/* 오른쪽: 제시 단어 + 연료 게이지 */}
        <div className="flex flex-col justify-center space-y-5 md:col-span-7">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-sky-200">
              <span>로켓 연료 충전률</span>
              <span className="font-mono tabular-nums">{progressPercent}%</span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 p-6 text-center backdrop-blur-xs">
            <div className="text-xs font-medium text-sky-200 mb-1">
              현재 충전할 낱말 ({currentWord.length}글자)
            </div>
            <div className="font-display text-5xl tracking-wide text-white">
              {currentWord}
            </div>
            <div className="mt-2 text-xs text-sky-200">
              다음 낱말: {deck[(wordIdx + 1) % deck.length]}
            </div>
          </div>
        </div>
      </div>

      {/* 입력 */}
      <div className="mx-auto max-w-xl space-y-2 text-center">
        <ImeTypingInput
          disabled={isEnded}
          onSubmit={handleSubmit}
          placeholder="낱말을 입력하고 스페이스바 또는 엔터를 누르세요"
        />
        <p className="text-sm font-medium text-slate-600">{feedback}</p>
      </div>
    </div>
  );
};
