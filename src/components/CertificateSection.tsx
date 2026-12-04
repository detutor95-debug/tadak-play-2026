import React from 'react';
import { Award, Printer, Trophy, CheckCircle2, Lock } from 'lucide-react';
import { BADGE_CATALOG, GRADE_CONFIGS } from '../data/wordBanks';
import { BadgeId, SessionState, StudentInfo } from '../types';

interface CertificateSectionProps {
  session: SessionState;
  onUpdateStudentInfo: (patch: Partial<StudentInfo>) => void;
}

const ALL_BADGE_IDS: BadgeId[] = [
  'first_step',
  'position_master',
  'punctuation_explorer',
  'word_wizard',
  'speed_of_light',
  'legendary_master',
  'game_challenger',
  'score_1000',
];

export const CertificateSection: React.FC<CertificateSectionProps> = ({
  session,
  onUpdateStudentInfo,
}) => {
  const gradeConfig = session.gradeGroup ? GRADE_CONFIGS[session.gradeGroup] : null;
  const todayStr = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const studentDisplayName = (() => {
    const g = session.studentInfo.grade.trim();
    const c = session.studentInfo.classNum.trim();
    const n = session.studentInfo.name.trim();
    const prefix = [g ? `${g}학년` : '', c ? `${c}반` : ''].filter(Boolean).join(' ');
    if (prefix && n) return `${prefix} ${n}`;
    if (n) return n;
    if (prefix) return `${prefix} 학생`;
    return '이름을 입력해 주세요';
  })();

  return (
    <div className="space-y-8">
      {/* 상단: 학생 정보 입력 + 오늘의 타자 인증서 미리보기 */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* 왼쪽: 학년·반·이름 입력 폼 & 캡처 안내 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 lg:col-span-4">
          <div>
            <h2 className="font-display text-2xl text-slate-900 mb-1">
              내 인증서 만들기
            </h2>
            <p className="text-sm text-slate-600">
              학년, 반, 이름을 적으면 오른쪽 인증서에 바로 반영돼요. 완성된 인증서를
              화면 캡처해서 제출해 보세요!
            </p>
          </div>

          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-700">학년</span>
                <input
                  type="text"
                  maxLength={4}
                  value={session.studentInfo.grade}
                  onChange={(e) => onUpdateStudentInfo({ grade: e.target.value })}
                  placeholder="예: 3"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-700">반</span>
                <input
                  type="text"
                  maxLength={4}
                  value={session.studentInfo.classNum}
                  onChange={(e) => onUpdateStudentInfo({ classNum: e.target.value })}
                  placeholder="예: 2"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700">이름</span>
              <input
                type="text"
                maxLength={12}
                value={session.studentInfo.name}
                onChange={(e) => onUpdateStudentInfo({ name: e.target.value })}
                placeholder="예: 김하늘"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-blue-600 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>인증서 인쇄 / PDF 저장</span>
          </button>

          <p className="text-xs leading-relaxed text-slate-500">
            * 화면 캡처 방법: 윈도우(Win + Shift + S) 또는 태블릿/크롬북 화면 캡처
            기능으로 오른쪽 인증서 카드를 깔끔하게 저장할 수 있어요.
          </p>
        </div>

        {/* 오른쪽: 캡처용 오늘의 타자 인증서 카드 */}
        <div className="lg:col-span-8">
          <div
            id="certificate-card"
            className="relative overflow-hidden rounded-2xl border-4 border-amber-300 bg-white p-8 sm:p-10 shadow-sm"
          >
            {/* 내부 장식 테두리 */}
            <div className="rounded-xl border border-amber-200 bg-gradient-to-b from-amber-50/40 via-white to-sky-50/30 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
                <div>
                  <p className="text-xs font-bold text-amber-700 mb-1">
                    타닥타닥! 디지털 놀이터 공식 기록증
                  </p>
                  <h3 className="font-display text-3xl sm:text-4xl text-slate-900">
                    오늘의 타자 인증서
                  </h3>
                </div>
                <div className="text-right text-xs text-slate-500 tabular-nums">
                  <div>{todayStr}</div>
                  <div className="font-bold text-slate-700 mt-0.5">
                    {gradeConfig ? gradeConfig.label : ''}
                  </div>
                </div>
              </div>

              {/* 수여자 성명 */}
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-500 block mb-1">
                    인증 학생
                  </span>
                  <div className="font-display text-3xl text-blue-700">
                    {studentDisplayName}
                  </div>
                </div>
                <p className="text-sm text-slate-600 max-w-sm">
                  위 학생은 오늘 바른 자세와 꾸준한 노력으로 한국어 타자 실력을 열심히
                  갈고닦았음을 인증합니다.
                </p>
              </div>

              {/* 핵심 기록 3칸 */}
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-xl border border-slate-200 bg-white p-4 tabular-nums">
                <div>
                  <div className="text-xs font-medium text-slate-500">오늘의 최고 타수</div>
                  <div className="font-mono text-2xl font-extrabold text-blue-700 mt-0.5">
                    {session.bestCpm}타
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">최고 정확도</div>
                  <div className="font-mono text-2xl font-extrabold text-emerald-700 mt-0.5">
                    {session.bestAccuracy}%
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">총 누적 게임 점수</div>
                  <div className="font-mono text-2xl font-extrabold text-amber-700 mt-0.5">
                    {session.totalGameScore.toLocaleString()}점
                  </div>
                </div>
              </div>

              {/* 획득 배지 + 인증 도장 */}
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div className="flex-1 min-w-[220px]">
                  <div className="text-xs font-bold text-slate-500 mb-2">
                    획득한 배지 ({session.earnedBadges.length} / {ALL_BADGE_IDS.length})
                  </div>
                  {session.earnedBadges.length > 0 ? (
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-bold text-slate-800">
                      {session.earnedBadges.map((id) => (
                        <span key={id} className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                          <span>{BADGE_CATALOG[id].title}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      아직 획득한 배지가 없어요. 연습이나 게임을 한 번 완료해 보세요!
                    </p>
                  )}
                </div>

                {/* 공식 SVG 인증 도장 */}
                <div className="shrink-0 flex items-center gap-3">
                  <svg
                    width="74"
                    height="74"
                    viewBox="0 0 80 80"
                    aria-label="참 잘했어요 인증 도장"
                  >
                    <circle
                      cx="40"
                      cy="40"
                      r="35"
                      fill="#FEF2F2"
                      stroke="#E11D48"
                      strokeWidth="3"
                      strokeDasharray="4 2"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="27"
                      fill="none"
                      stroke="#E11D48"
                      strokeWidth="1.5"
                    />
                    <text
                      x="40"
                      y="36"
                      textAnchor="middle"
                      fill="#BE123C"
                      fontSize="11"
                      fontWeight="bold"
                    >
                      참 잘했어요
                    </text>
                    <text
                      x="40"
                      y="52"
                      textAnchor="middle"
                      fill="#BE123C"
                      fontSize="10"
                      fontWeight="bold"
                    >
                      타자왕 인증
                    </text>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 배지 도감 전체 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-2xl text-slate-900">
            배지 도감 ({session.earnedBadges.length} / {ALL_BADGE_IDS.length} 획득)
          </h3>
          <span className="text-xs text-slate-500">
            조건을 달성하면 자동으로 배지가 열려요
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ALL_BADGE_IDS.map((badgeId) => {
            const info = BADGE_CATALOG[badgeId];
            const unlocked = session.earnedBadges.includes(badgeId);
            return (
              <div
                key={badgeId}
                className={`rounded-xl border p-4 transition-colors ${
                  unlocked
                    ? info.colorClass
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-base font-extrabold">{info.title}</span>
                  {unlocked ? (
                    <Award className="h-5 w-5 shrink-0" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0" />
                  )}
                </div>
                <p className="text-xs leading-relaxed opacity-90">{info.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 최근 연습 기록 */}
      {session.practiceHistory.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-blue-600" />
            <h3 className="font-display text-xl text-slate-900">
              오늘의 연습 기록 ({session.practiceHistory.length}회)
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {session.practiceHistory.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm tabular-nums"
              >
                <div className="font-bold text-slate-800">{item.subLabel}</div>
                <div className="flex items-center gap-5 text-slate-600">
                  <span>
                    타수 <strong className="font-mono text-blue-700">{item.cpm}타</strong>
                  </span>
                  <span>
                    정확도 <strong className="font-mono text-emerald-700">{item.accuracy}%</strong>
                  </span>
                  <span className="text-xs text-slate-400">{item.completedAt}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
