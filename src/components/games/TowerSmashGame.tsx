import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Layers, Timer } from 'lucide-react';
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

interface TowerSmashGameProps {
  gradeGroup: GradeGroup;
  difficulty: Difficulty;
  soundEnabled: boolean;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const TOWER_CONFIG: Record<
  Difficulty,
  { layers: number; timeLimitSec: number; typoTimePenaltySec: number }
> = {
  beginner: { layers: 10, timeLimitSec: 70, typoTimePenaltySec: 0 },
  intermediate: { layers: 14, timeLimitSec: 60, typoTimePenaltySec: 0 },
  advanced: { layers: 18, timeLimitSec: 50, typoTimePenaltySec: 2 },
};

const MAX_HEARTS = 5;

const BLOCK_COLORS = [
  'bg-amber-100 border-amber-400 text-amber-950',
  'bg-sky-100 border-sky-400 text-sky-950',
  'bg-emerald-100 border-emerald-400 text-emerald-950',
  'bg-rose-100 border-rose-400 text-rose-950',
  'bg-violet-100 border-violet-400 text-violet-950',
];

interface TowerBlock {
  id: number;
  word: string;
  colorClass: string;
}

export const TowerSmashGame: React.FC<TowerSmashGameProps> = ({
  gradeGroup,
  difficulty,
  soundEnabled,
  onFinish,
  onExit,
}) => {
  const cfg = TOWER_CONFIG[difficulty];
  const multiplier = getDifficultyMultiplier(difficulty);

  const [blocks, setBlocks] = useState<TowerBlock[]>(() => {
    const words = buildNonRepeatingSequence(
      getWordPool(gradeGroup, difficulty),
      cfg.layers
    );
    return words.map((word, idx) => ({
      id: idx + 1,
      word,
      colorClass: BLOCK_COLORS[idx % BLOCK_COLORS.length],
    }));
  });

  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [timeLeft, setTimeLeft] = useState(cfg.timeLimitSec);
  const [baseScore, setBaseScore] = useState(0);
  const [feedback, setFeedback] = useState(
    '가장 아래층 블록에 적힌 낱말을 입력해 탑을 한 층씩 무너뜨리세요!'
  );
  const [isEnded, setIsEnded] = useState(false);

  const stateRef = useRef({
    remainingLayers: cfg.layers,
    hearts: MAX_HEARTS,
    baseScore: 0,
    correctCount: 0,
    wrongCount: 0,
    keystrokes: 0,
    startTime: Date.now(),
    finished: false,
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
      const bonus = won ? 200 + s.hearts * 30 : 0;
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
        detailLabel: `남은 탑 ${s.remainingLayers}층`,
      });
    },
    [multiplier, onFinish, soundEnabled]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (stateRef.current.finished) return;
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

  // blocks[0]이 가장 아래층 블록!
  const bottomBlock = blocks[0];
  const visibleBlocks = blocks.slice(0, 7); // 아래층부터 위로 7층까지 표시

  const handleSubmit = (value: string) => {
    const s = stateRef.current;
    if (s.finished || !bottomBlock) return;

    if (value === bottomBlock.word) {
      soundFx.smash(soundEnabled);
      s.correctCount += 1;
      s.keystrokes += countKeystrokes(bottomBlock.word) + 1;
      s.baseScore += 55;
      s.remainingLayers = Math.max(0, s.remainingLayers - 1);

      const nextBlocks = blocks.slice(1);
      setBlocks(nextBlocks);
      setBaseScore(s.baseScore);
      setFeedback(`쿵! "${bottomBlock.word}" 블록을 부수었어요! (${s.remainingLayers}층 남음)`);

      if (nextBlocks.length === 0) {
        finishGame(true, `${cfg.layers}층 블록 탑을 멋지게 모두 무너뜨렸어요!`);
      }
    } else {
      soundFx.typo(soundEnabled);
      s.wrongCount += 1;
      if (difficulty === 'beginner') {
        setFeedback('오타예요! 초급은 하트와 시간이 줄지 않으니 다시 쳐 봐요.');
      } else {
        s.hearts = Math.max(0, s.hearts - 1);
        setHearts(s.hearts);
        if (cfg.typoTimePenaltySec > 0) {
          setTimeLeft((t) => {
            const nextT = Math.max(0, t - cfg.typoTimePenaltySec);
            if (nextT === 0) {
              finishGame(false, '오타로 시간이 모두 소진되었어요!');
            }
            return nextT;
          });
          setFeedback(
            `오타! 하트 1개와 시간 ${cfg.typoTimePenaltySec}초가 줄어들었어요.`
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
            ⑤ 탑 무너뜨리기 · {DIFFICULTY_INFO[difficulty].shortLabel}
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
          <div className="flex items-center gap-1.5 text-blue-700">
            <Layers className="h-4 w-4" />
            <span>남은 층: {blocks.length} / {cfg.layers}층</span>
          </div>
          <div className="text-amber-700">
            점수: <span className="font-mono">{Math.round(baseScore * multiplier)}점</span>
          </div>
        </div>
      </div>

      {/* 블록 탑 무대 */}
      <div className="relative flex h-[380px] flex-col items-center justify-end overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-50 via-emerald-50/40 to-emerald-100/60 px-6 pb-8">
        {blocks.length > 7 && (
          <div className="mb-2 text-xs font-bold text-slate-500">
            위로 {blocks.length - 7}개 층이 더 쌓여 있어요!
          </div>
        )}

        {/* 아래층(index 0)이 바닥에 놓이도록 flex-col-reverse 사용 */}
        <div className="flex w-full max-w-sm flex-col-reverse items-center gap-1.5">
          {visibleBlocks.map((block, idx) => {
            const isBottom = idx === 0;
            return (
              <div
                key={block.id}
                className={`flex w-full items-center justify-center rounded-xl border-2 px-5 transition-all duration-150 ${
                  isBottom
                    ? 'h-16 border-blue-600 bg-white text-3xl font-extrabold text-slate-900 shadow-md ring-4 ring-blue-100'
                    : `h-10 text-base font-bold opacity-85 ${block.colorClass}`
                }`}
              >
                <span>{block.word}</span>
                {isBottom && (
                  <span className="ml-3 text-xs font-bold text-blue-600">
                    지금 부술 층
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* 잔디 바닥 */}
        <div className="absolute inset-x-0 bottom-0 h-5 border-t border-emerald-300 bg-emerald-500/20" />
      </div>

      {/* 입력 */}
      <div className="mx-auto max-w-xl space-y-2 text-center">
        <ImeTypingInput
          disabled={isEnded}
          onSubmit={handleSubmit}
          placeholder="맨 아래층 블록의 낱말을 입력하고 스페이스바 또는 엔터를 누르세요"
        />
        <p className="text-sm font-medium text-slate-600">{feedback}</p>
      </div>
    </div>
  );
};
