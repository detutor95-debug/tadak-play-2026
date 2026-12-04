import React from 'react';
import { ArrowRight, BookOpen, Gamepad2, Award } from 'lucide-react';
import { GRADE_CONFIGS } from '../data/wordBanks';
import { GradeGroup } from '../types';

interface GradeSelectionScreenProps {
  onSelectGrade: (gradeGroup: GradeGroup) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_playground_desk_1796351747680.jpg';

export const GradeSelectionScreen: React.FC<GradeSelectionScreenProps> = ({
  onSelectGrade,
}) => {
  const gradeOrder: GradeGroup[] = ['low', 'mid', 'high'];

  const gradeVisuals: Record<
    GradeGroup,
    { badgeText: string; accentBtn: string; ringHover: string; numberTag: string }
  > = {
    low: {
      badgeText: '기초 탄탄 · 쉬운 낱말',
      accentBtn: 'bg-emerald-600 group-hover:bg-emerald-700 text-white',
      ringHover: 'hover:border-emerald-400 hover:shadow-md',
      numberTag: '1~2',
    },
    mid: {
      badgeText: '교과 어휘 · 정확도 향상',
      accentBtn: 'bg-blue-600 group-hover:bg-blue-700 text-white',
      ringHover: 'hover:border-blue-400 hover:shadow-md',
      numberTag: '3~4',
    },
    high: {
      badgeText: '실전 문장 · 고속 도전',
      accentBtn: 'bg-amber-600 group-hover:bg-amber-700 text-white',
      ringHover: 'hover:border-amber-400 hover:shadow-md',
      numberTag: '5~6',
    },
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 flex flex-col">
      {/* 상단 심플 브랜딩 바 */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-2xl tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            타닥타닥! 디지털 놀이터
          </span>
          <div className="hidden sm:flex items-center gap-4 text-sm text-slate-500">
            <span>로그인 없이 바로 시작</span>
            <span aria-hidden="true">·</span>
            <span>초등 1~6학년 공용 타자 놀이터</span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-10">
        {/* 히어로 2단 분할 섹션 */}
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 mb-10">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-bold text-blue-600 mb-2">
              초등학생 맞춤형 한국어 타자 연습 &amp; 미니게임 5종
            </p>
            <h1 className="font-display text-4xl sm:text-5xl leading-tight text-slate-900 mb-4">
              우리 학년을 고르면 바로 시작해요!
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-slate-600 max-w-xl mb-6">
              아이디나 비밀번호가 필요 없어요. 내 학년에 맞는 버튼을 눌러 자리 연습,
              낱말 연습, 신나는 타자 게임 5종까지 마음껏 즐겨 보세요.
            </p>
            <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-700">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-600" />
                <span>자리·낱말·글 연습</span>
              </div>
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 text-emerald-600" />
                <span>타자 게임 5종</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-600" />
                <span>오늘의 타자 인증서</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[240px] overflow-hidden rounded-2xl border border-slate-200 bg-sky-50 shadow-sm">
              <img
                src={HERO_IMAGE}
                alt="햇살 가득한 초등학교 책상 위 알록달록한 키보드와 공책 일러스트"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* 3개 학년군 큰 카드 버튼 */}
        <section aria-label="학년 선택">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-2xl text-slate-900">
              먼저 나의 학년을 선택해 주세요
            </h2>
            <span className="text-sm text-slate-500">
              입장 후에도 위쪽에서 언제든 학년을 바꿀 수 있어요
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {gradeOrder.map((gradeKey) => {
              const cfg = GRADE_CONFIGS[gradeKey];
              const vis = gradeVisuals[gradeKey];
              return (
                <button
                  key={gradeKey}
                  type="button"
                  onClick={() => onSelectGrade(gradeKey)}
                  className={`group flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white p-7 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 ${vis.ringHover}`}
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="font-display text-3xl text-slate-900 tabular-nums">
                        {vis.numberTag}학년
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {vis.badgeText}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-slate-900 mb-2">
                      {cfg.label}
                    </h3>
                    <p className="text-base font-bold text-blue-700 mb-3 tabular-nums">
                      {cfg.subtitle}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-600 mb-6">
                      {cfg.description}
                    </p>
                  </div>

                  <div
                    className={`flex w-full items-center justify-between rounded-xl px-5 py-3.5 text-base font-bold transition-colors ${vis.accentBtn}`}
                  >
                    <span className="whitespace-nowrap">이 학년으로 입장하기</span>
                    <ArrowRight className="h-5 w-5 transition-transform duration-150 group-hover:translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
