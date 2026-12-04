import React from 'react';
import { Award, Heart, RotateCcw, ArrowLeft } from 'lucide-react';
import { GameResult } from '../../types';

interface GameResultModalProps {
  gameTitle: string;
  result: GameResult;
  previousTotalScore: number;
  onReplay: () => void;
  onExit: () => void;
}

export const GameResultModal: React.FC<GameResultModalProps> = ({
  gameTitle,
  result,
  previousTotalScore,
  onReplay,
  onExit,
}) => {
  const newTotalScore = previousTotalScore + result.finalScore;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${gameTitle} 결과`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl animate-pop-in">
        <div className="text-center">
          <div
            className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${
              result.won
                ? 'bg-amber-50 text-amber-600'
                : 'bg-rose-50 text-rose-600'
            }`}
          >
            {result.won ? (
              <Award className="h-8 w-8" />
            ) : (
              <Heart className="h-8 w-8" />
            )}
          </div>

          <p className="text-xs font-bold text-slate-500 mb-1">{gameTitle}</p>
          <h3 className="font-display text-3xl text-slate-900 mb-1.5">
            {result.won ? '승리했어요! 정말 멋져요!' : '아쉬워요! 다시 도전해 볼까요?'}
          </h3>
          <p className="text-sm text-slate-600 mb-5">{result.reason}</p>
        </div>

        {/* 점수 합산 내역 */}
        <div className="mb-5 rounded-xl bg-slate-50 p-4 space-y-2.5 text-sm tabular-nums">
          <div className="flex items-center justify-between text-slate-600">
            <span>기본 점수 × 난이도 배율({result.multiplier.toFixed(1)}배)</span>
            <span className="font-mono font-bold text-slate-900">
              {result.baseScore.toLocaleString()} × {result.multiplier.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center justify-between text-blue-700 font-bold">
            <span>이번 게임 획득 점수</span>
            <span className="font-mono text-lg">+{result.finalScore.toLocaleString()}점</span>
          </div>
          <div className="border-t border-slate-200 pt-2.5 flex items-center justify-between font-bold text-slate-900">
            <span>총 누적 게임 점수</span>
            <span className="font-mono text-xl text-amber-700">
              {newTotalScore.toLocaleString()}점
            </span>
          </div>
        </div>

        {/* 세부 기록 */}
        <div className="mb-6 grid grid-cols-3 gap-2 text-center rounded-xl border border-slate-200 p-3 tabular-nums">
          <div>
            <div className="text-xs text-slate-500">평균 타수</div>
            <div className="font-mono text-base font-bold text-slate-900">{result.cpm}타</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">정확도</div>
            <div className="font-mono text-base font-bold text-emerald-700">{result.accuracy}%</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">남은 하트</div>
            <div className="font-mono text-base font-bold text-rose-600">{result.heartsLeft}개</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>게임 목록</span>
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>다시 하기</span>
          </button>
        </div>
      </div>
    </div>
  );
};
