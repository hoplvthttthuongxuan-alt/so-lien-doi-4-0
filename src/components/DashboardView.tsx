import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Baby,
  CalendarCheck,
  CalendarDays,
  Flag,
  FolderOpen,
  GraduationCap,
  HeartHandshake,
  School,
  Settings2,
  Shield,
  Star,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { APP_ASSETS, isSafeImageUrl, resolveEmblemUrl } from '../config/assets';
import {
  computeClassRankings,
  computeDashboardStats,
  computeGradeChartData,
  computeGradeCompetitionComparison,
  computeMemberStructureData,
  computeMonthlyActivitiesData,
  computeProgramProgressData,
  computeWeeklyScoreTrend,
} from '../utils/analytics';
import { RouteId } from '../types/domain';

export const DashboardView: React.FC = () => {
  const { state, activeSchoolYearId, setActiveRoute, currentUser, setShowSetupWizard } = useApp();

  const [semester, setSemester] = useState<'all' | '1' | '2'>('all');
  const [month, setMonth] = useState<'all' | number>('all');
  const [weekNumber, setWeekNumber] = useState<'all' | number>('all');
  const [grade, setGrade] = useState<'all' | number>('all');
  const [statSource, setStatSource] = useState<'official' | 'detailed'>('official');

  const official = state.school.officialSummary;
  const usingOfficial = Boolean(official) && statSource === 'official';

  const filters = useMemo(
    () => ({ schoolYearId: activeSchoolYearId, semester, month, weekNumber, grade }),
    [activeSchoolYearId, semester, month, weekNumber, grade]
  );

  const kpis = useMemo(() => computeDashboardStats(state, filters), [state, filters]);
  const liveGradeData = useMemo(
    () => computeGradeChartData(state.classes, state.students, activeSchoolYearId),
    [state.classes, state.students, activeSchoolYearId]
  );
  const livePieData = useMemo(
    () => computeMemberStructureData(state.students, activeSchoolYearId),
    [state.students, activeSchoolYearId]
  );

  const gradeData = useMemo(() => {
    if (usingOfficial && official) {
      return official.gradeBreakdown.map((g) => ({
        gradeLabel: `Khối ${g.grade}`,
        grade: g.grade,
        classes: g.classes,
        total: g.teamMembers + g.youngPioneers,
        doiVien: g.teamMembers,
        nhiDong: g.youngPioneers,
      }));
    }
    return liveGradeData;
  }, [usingOfficial, official, liveGradeData]);

  const pieData = useMemo(() => {
    if (usingOfficial && official) {
      return [
        { name: 'Đội viên', value: official.totalTeamMembers, color: '#D71920' },
        { name: 'Nhi đồng', value: official.totalYoungPioneers, color: '#F59E0B' },
      ];
    }
    return livePieData;
  }, [usingOfficial, official, livePieData]);

  const weeklyTrend = useMemo(
    () => computeWeeklyScoreTrend(state.competitionScores, activeSchoolYearId),
    [state.competitionScores, activeSchoolYearId]
  );
  const gradeCompetition = useMemo(
    () => computeGradeCompetitionComparison(state.competitionScores, activeSchoolYearId),
    [state.competitionScores, activeSchoolYearId]
  );
  const monthlyActivities = useMemo(
    () => computeMonthlyActivitiesData(state.activities, activeSchoolYearId),
    [state.activities, activeSchoolYearId]
  );
  const programProgress = useMemo(
    () => computeProgramProgressData(state.workPlans, activeSchoolYearId),
    [state.workPlans, activeSchoolYearId]
  );
  const topClasses = useMemo(
    () => computeClassRankings(state.classes, state.competitionScores, filters, false).slice(0, 5),
    [state.classes, state.competitionScores, filters]
  );

  const activeYear = state.schoolYears.find((y) => y.id === activeSchoolYearId);
  const logoSrc = resolveEmblemUrl(state.school.logoUrl);
  const bannerSrc = isSafeImageUrl(state.school.bannerUrl) ? state.school.bannerUrl : APP_ASSETS.bannerPhoto;

  const selectedGradeOfficial =
    usingOfficial && official && grade !== 'all'
      ? official.gradeBreakdown.find((g) => g.grade === Number(grade))
      : null;

  const displayTotals = useMemo(() => {
    if (!usingOfficial || !official) {
      return {
        students: kpis.totalStudents,
        classes: kpis.totalClasses,
        teamMembers: kpis.totalTeamMembers,
        youngPioneers: kpis.totalYoungPioneers,
        branches: kpis.totalBranches,
        pioneerClasses: kpis.totalYoungPioneerClasses,
        starsOrSupervisors: kpis.totalStarGroups,
        starsLabel: 'Tổng số Sao nhi đồng',
        bchOrSupervisors: kpis.totalSupervisors,
        bchLabel: 'Phụ trách Đội',
      };
    }
    if (selectedGradeOfficial) {
      return {
        students: selectedGradeOfficial.teamMembers + selectedGradeOfficial.youngPioneers,
        classes: selectedGradeOfficial.classes,
        teamMembers: selectedGradeOfficial.teamMembers,
        youngPioneers: selectedGradeOfficial.youngPioneers,
        branches: selectedGradeOfficial.branches,
        pioneerClasses: selectedGradeOfficial.grade <= 3 ? selectedGradeOfficial.classes : 0,
        starsOrSupervisors: official.totalStarSupervisors,
        starsLabel: 'Phụ trách Sao nhi đồng',
        bchOrSupervisors: official.totalExecutiveBoard,
        bchLabel: 'Ban Chỉ huy Liên đội',
      };
    }
    return {
      students: official.totalStudents,
      classes: official.totalClasses,
      teamMembers: official.totalTeamMembers,
      youngPioneers: official.totalYoungPioneers,
      branches: official.totalBranches,
      pioneerClasses: official.totalYoungPioneerClasses,
      starsOrSupervisors: official.totalStarSupervisors,
      starsLabel: 'Phụ trách Sao nhi đồng',
      bchOrSupervisors: official.totalExecutiveBoard,
      bchLabel: 'Ban Chỉ huy Liên đội',
    };
  }, [usingOfficial, official, selectedGradeOfficial, kpis]);

  const kpiCards: {
    label: string;
    value: number;
    icon: React.ComponentType<{ className?: string }>;
    valueColorClass: string;
    iconGradientClass: string;
    topBarClass: string;
    route: RouteId;
  }[] = [
    { label: 'Tổng số học sinh', value: displayTotals.students, icon: Users, valueColorClass: 'text-[#1D4ED8] dark:text-blue-400', iconGradientClass: 'from-[#2563EB] to-[#123B80]', topBarClass: 'from-[#2563EB] to-[#3B82F6]', route: 'students' },
    { label: 'Tổng số lớp', value: displayTotals.classes, icon: GraduationCap, valueColorClass: 'text-violet-700 dark:text-violet-400', iconGradientClass: 'from-violet-600 to-purple-700', topBarClass: 'from-violet-500 to-purple-600', route: 'classes' },
    { label: 'Tổng số đội viên', value: displayTotals.teamMembers, icon: Flag, valueColorClass: 'text-[#D71920] dark:text-red-400', iconGradientClass: 'from-[#EF2B33] to-[#B91C1C]', topBarClass: 'from-[#D71920] to-[#EF4444]', route: 'members' },
    { label: 'Tổng số nhi đồng', value: displayTotals.youngPioneers, icon: Baby, valueColorClass: 'text-amber-600 dark:text-amber-400', iconGradientClass: 'from-amber-400 to-orange-500', topBarClass: 'from-amber-400 to-orange-500', route: 'children' },
    { label: 'Tổng số Chi đội (K4–5)', value: displayTotals.branches, icon: Shield, valueColorClass: 'text-[#123B80] dark:text-sky-300', iconGradientClass: 'from-[#0284C7] to-[#123B80]', topBarClass: 'from-[#0284C7] to-[#123B80]', route: 'branches' },
    { label: 'Tổng số lớp Nhi đồng (K1–3)', value: displayTotals.pioneerClasses, icon: School, valueColorClass: 'text-[#16A34A] dark:text-emerald-400', iconGradientClass: 'from-emerald-500 to-green-700', topBarClass: 'from-emerald-500 to-green-600', route: 'classes' },
    { label: displayTotals.starsLabel, value: displayTotals.starsOrSupervisors, icon: Star, valueColorClass: 'text-yellow-600 dark:text-yellow-400', iconGradientClass: 'from-yellow-400 to-amber-500', topBarClass: 'from-yellow-400 to-amber-500', route: 'star-groups' },
    { label: displayTotals.bchLabel, value: displayTotals.bchOrSupervisors, icon: UserCheck, valueColorClass: 'text-indigo-700 dark:text-indigo-400', iconGradientClass: 'from-indigo-500 to-blue-700', topBarClass: 'from-indigo-500 to-blue-600', route: 'executive-board' },
    { label: 'Hoạt động đã tổ chức', value: kpis.completedActivities, icon: CalendarCheck, valueColorClass: 'text-[#16A34A] dark:text-emerald-400', iconGradientClass: 'from-green-500 to-emerald-700', topBarClass: 'from-green-500 to-emerald-600', route: 'events' },
    { label: 'Hoạt động sắp diễn ra', value: kpis.upcomingActivities, icon: CalendarDays, valueColorClass: 'text-orange-600 dark:text-orange-400', iconGradientClass: 'from-orange-500 to-red-500', topBarClass: 'from-orange-400 to-red-500', route: 'calendar' },
    { label: 'Đội viên được tuyên dương', value: kpis.honoredStudents, icon: Award, valueColorClass: 'text-[#D71920] dark:text-rose-400', iconGradientClass: 'from-rose-500 to-[#D71920]', topBarClass: 'from-rose-500 to-[#D71920]', route: 'good-deeds' },
    { label: 'Hồ sơ và minh chứng', value: kpis.totalDocuments, icon: FolderOpen, valueColorClass: 'text-teal-700 dark:text-teal-400', iconGradientClass: 'from-teal-500 to-cyan-700', topBarClass: 'from-teal-500 to-cyan-600', route: 'archive' },
  ];

  const goodDeeds = state.achievements
    .filter((a) => a.schoolYearId === activeSchoolYearId && a.approvedForDisplay)
    .slice(0, 4);
  const latestActivities = state.activities
    .filter((a) => a.schoolYearId === activeSchoolYearId)
    .slice(0, 4);
  const weekTasks = state.workPlans
    .filter((w) => w.schoolYearId === activeSchoolYearId)
    .slice(0, 4);
  const galleryPhotos = state.documents
    .filter((d) => d.schoolYearId === activeSchoolYearId && d.docType === 'photo_evidence' && !d.trashed)
    .slice(0, 3);
  const notifications = state.notifications
    .filter((n) => n.schoolYearId === activeSchoolYearId)
    .slice(0, 3);

  const availableWeeks = Array.from(
    new Set(
      state.competitionScores
        .filter((s) => s.schoolYearId === activeSchoolYearId)
        .map((s) => s.weekNumber)
    )
  ).sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* 1. Institutional Hero Banner */}
      <section
        aria-label="Banner nhận diện Liên đội Trường Tiểu học Thường Xuân"
        className="relative rounded-2xl overflow-hidden text-white shadow-lg border border-blue-900/20"
        style={{
          background: `linear-gradient(125deg, ${state.school.primaryNavy || '#123B80'} 0%, #174699 52%, ${state.school.primaryBlue || '#2563EB'} 100%)`,
        }}
      >
        {/* 5-petal pioneer color ribbon along top edge */}
        <div className="relative z-20 h-1.5 w-full pioneer-ribbon-bar" aria-hidden="true" />

        {/* Subtle tech grid SVG motif */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
        >
          <defs>
            <pattern id="sld-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#sld-grid)" />
        </svg>

        <div className="relative z-10 p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Emblem */}
          <div className="lg:col-span-2 flex justify-start lg:justify-center">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white p-2 shadow-xl border-4 border-[#FFD54F] shrink-0 overflow-hidden flex items-center justify-center">
              <img
                src={logoSrc}
                alt="Huy hiệu Đội TNTP Hồ Chí Minh"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Center: Institutional Titles */}
          <div className="lg:col-span-6 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold tracking-wide text-[#FFD54F]">
              <span>ĐỘI TNTP HỒ CHÍ MINH</span>
              <span aria-hidden="true">·</span>
              <span className="text-blue-100">{state.school.address}</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              {state.school.teamName.toUpperCase()}
            </h2>
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white text-balance drop-shadow-xs">
              SỔ LIÊN ĐỘI <span className="text-[#FFD54F]">4.0</span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-blue-100 tracking-wide">
              KHÔNG GIAN QUẢN LÝ VÀ KẾT NỐI CÔNG TÁC ĐỘI SỐ
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center px-3.5 py-1 rounded-lg bg-gradient-to-r from-[#FFE066] to-[#F5B700] text-[#123B80] text-xs font-extrabold tracking-wide shadow-sm">
                NĂM HỌC {activeYear?.name || state.school.currentSchoolYear}
              </span>
              <span className="text-xs sm:text-sm font-medium text-white/95">
                {state.school.slogan}
              </span>
            </div>
            <div className="pt-2.5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setActiveRoute('scoring')}
                className="btn-raised-red inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-[#FFD54F]" />
                Chấm điểm thi đua
              </button>
              {currentUser && ['admin', 'tpt'].includes(currentUser.role) && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('settings')}
                    className="btn-raised-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    Tùy chỉnh nhận diện
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSetupWizard(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-bold shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    Hướng dẫn cài đặt 9 bước
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right: Activity Photo */}
          <div className="lg:col-span-4">
            <div className="rounded-xl overflow-hidden border-2 border-[#FFD54F]/60 shadow-lg aspect-[16/10] bg-[#0f2f68]">
              <img
                src={bannerSrc}
                alt="Hoạt động học sinh đeo khăn quàng đỏ tại Trường Tiểu học Thường Xuân"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-bottom"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 1.5 Official School Leadership & Scale Strip */}
      <section
        aria-label="Thông tin chung nhà trường và Liên đội"
        className="bg-gradient-to-r from-blue-50/90 via-white to-amber-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 border border-blue-200/70 dark:border-slate-800 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-700 dark:text-slate-300">
          <span>
            <strong className="text-[#123B80] dark:text-blue-300">Hiệu trưởng:</strong> {state.school.principalName || '—'}
          </span>
          {state.school.vicePrincipals && (
            <span>
              <strong className="text-[#123B80] dark:text-blue-300">PHT:</strong> {state.school.vicePrincipals}
            </span>
          )}
          <span>
            <strong className="text-[#123B80] dark:text-blue-300">TPT Đội:</strong>{' '}
            <span className="font-bold text-[#D71920]">{state.school.tptName || '—'}</span>
          </span>
          {state.school.totalStaff ? (
            <span>
              <strong className="text-[#123B80] dark:text-blue-300">CB–GV–NV:</strong>{' '}
              <span className="font-mono-num font-bold text-slate-900 dark:text-white">{state.school.totalStaff}</span>
            </span>
          ) : null}
          {state.school.totalCampuses ? (
            <span>
              <strong className="text-[#123B80] dark:text-blue-300">Điểm trường:</strong>{' '}
              <span className="font-mono-num font-bold text-slate-900 dark:text-white">{String(state.school.totalCampuses).padStart(2, '0')}</span>
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setActiveRoute('team-profile')}
          className="btn-raised-white inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
        >
          Xem Hồ sơ Liên đội đầy đủ
          <ArrowUpRight className="w-3.5 h-3.5 text-[#D71920]" />
        </button>
      </section>

      {/* 2. Filter Bar */}
      <section
        aria-label="Bộ lọc thống kê tổng quan"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-base font-extrabold section-title-accent">
            Chỉ số hoạt động Liên đội
          </h3>
          {official && (
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs gap-1">
              <button
                type="button"
                onClick={() => setStatSource('official')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  usingOfficial
                    ? 'btn-raised-navy text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Quy mô chính thức ({official.totalStudents.toLocaleString('vi-VN')} HS)
              </button>
              <button
                type="button"
                onClick={() => setStatSource('detailed')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  !usingOfficial
                    ? 'btn-raised-navy text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Hồ sơ chi tiết đã nhập ({kpis.totalStudents} HS)
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Lọc theo học kỳ"
            value={semester}
            onChange={(e) => setSemester(e.target.value as 'all' | '1' | '2')}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">Cả năm học</option>
            <option value="1">Học kỳ I</option>
            <option value="2">Học kỳ II</option>
          </select>
          <select
            aria-label="Lọc theo tháng"
            value={month}
            onChange={(e) => setMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">Tất cả tháng</option>
            {[9, 10, 11, 12, 1, 2, 3, 4, 5].map((m) => (
              <option key={m} value={m}>Tháng {m}</option>
            ))}
          </select>
          <select
            aria-label="Lọc theo tuần"
            value={weekNumber}
            onChange={(e) => setWeekNumber(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">Tất cả tuần</option>
            {availableWeeks.map((w) => (
              <option key={w} value={w}>Tuần {w}</option>
            ))}
          </select>
          <select
            aria-label="Lọc theo khối lớp"
            value={grade}
            onChange={(e) => setGrade(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">Tất cả khối (1–5)</option>
            {[1, 2, 3, 4, 5].map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>
        </div>
      </section>

      {/* 3. 12 KPI Stat Cards */}
      <section aria-label="Thẻ thống kê chỉ tiêu" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveRoute(card.route)}
              className="group relative overflow-hidden text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-[#2563EB]/60 rounded-2xl p-4 pt-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex items-start justify-between gap-3"
            >
              <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${card.topBarClass}`} aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
                  {card.label}
                </div>
                <div className={`text-2xl sm:text-3xl font-extrabold mt-1.5 font-mono-num ${card.valueColorClass}`}>
                  {card.value.toLocaleString('vi-VN')}
                </div>
                <div className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                  <span>Xem chi tiết</span>
                  <ArrowUpRight className="w-3 h-3" />
                </div>
              </div>
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.iconGradientClass} text-white shadow-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </section>

      {/* 4. 6 Analytical Charts */}
      <section aria-label="Biểu đồ trực quan" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chart 1: Students by Grade */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#123B80] dark:text-blue-300">
                Thống kê học sinh theo khối lớp (Khối 1 – Khối 5)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Phân bổ Đội viên và Nhi đồng theo thực tế hồ sơ</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gradeData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="gradeLabel" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="doiVien" name="Đội viên" fill="#D71920" radius={[6, 6, 0, 0]} />
                <Bar dataKey="nhiDong" name="Nhi đồng" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Member Pie */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-[#D71920] dark:text-red-400">
              Cơ cấu Đội viên – Nhi đồng – Chưa xác định
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tính độc lập theo trạng thái xác nhận, không tự gán theo khối lớp
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Weekly Score Line */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-[#2563EB] dark:text-sky-400">
              Diễn biến điểm thi đua trung bình qua các tuần
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Xu hướng thực hiện nề nếp toàn Liên đội</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyTrend} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="weekLabel" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} domain={['auto', 'auto']} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="avgScore"
                  name="Điểm TB tuần"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#123B80' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Grade Competition Comparison */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-[#123B80] dark:text-blue-300">
              So sánh kết quả thi đua giữa các khối
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Điểm thi đua bình quân theo khối lớp</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gradeCompetition} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="gradeLabel" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="avgScore" name="Điểm TB khối" fill="#123B80" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 5: Program Progress */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-[#16A34A] dark:text-emerald-400">
              Tiến độ thực hiện chương trình công tác Đội
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Tổng hợp từ Sổ công tác TPT & Chương trình năm học</p>
          </div>
          <div className="space-y-3.5">
            {programProgress.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.label} ({item.count})
                  </span>
                  <span className="font-bold font-mono-num text-[#123B80] dark:text-blue-300">
                    {item.progress}%
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#123B80] via-[#2563EB] to-[#16A34A] transition-all"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 6: Monthly Activities */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-[#EA580C] dark:text-orange-400">
              Số lượng hoạt động theo tháng trong năm học
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Theo dõi nhịp độ tổ chức sự kiện và phong trào từ tháng 9 đến tháng 5</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyActivities} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completed" name="Đã tổ chức" fill="#16A34A" radius={[5, 5, 0, 0]} />
                <Bar dataKey="upcoming" name="Đang / Sắp tới" fill="#2563EB" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 5. Live Operational Highlights Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top 5 Competition Leaderboard */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-[#123B80] dark:text-blue-300 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              Top 5 lớp có điểm thi đua cao nhất
            </h3>
            <button
              type="button"
              onClick={() => setActiveRoute('rankings')}
              className="btn-raised-white px-3 py-1 rounded-lg text-xs font-bold cursor-pointer shrink-0"
            >
              Xem bảng xếp hạng
            </button>
          </div>
          {topClasses.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">Chưa có dữ liệu điểm thi đua.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {topClasses.map((row) => (
                <div key={row.classId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold tabular-nums shrink-0 shadow-xs ${
                        row.rank === 1
                          ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-[#123B80]'
                          : row.rank === 2
                          ? 'bg-slate-200 text-slate-800'
                          : row.rank === 3
                          ? 'bg-orange-200 text-orange-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        Lớp {row.className}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        Khối {row.grade} · {row.homeroomTeacher}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold font-mono-num text-[#123B80] dark:text-blue-300">
                      {row.totalScore} đ
                    </div>
                    <div className="text-[11px] text-slate-500">{row.entriesCount} tuần</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Good Deeds */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-extrabold text-[#D71920] dark:text-red-400 flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-[#D71920]" />
              Gương người tốt, việc tốt tiêu biểu
            </h3>
            <button
              type="button"
              onClick={() => setActiveRoute('good-deeds')}
              className="btn-raised-white px-3 py-1 rounded-lg text-xs font-bold cursor-pointer shrink-0"
            >
              Xem tất cả
            </button>
          </div>
          {goodDeeds.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">Chưa có gương việc tốt được duyệt.</p>
          ) : (
            <div className="space-y-3">
              {goodDeeds.map((item) => (
                <div key={item.id} className="pb-3 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {item.recipientName} · Lớp {item.className}
                    </span>
                    <span className="text-slate-500 tabular-nums">{item.date}</span>
                  </div>
                  <div className="text-xs font-semibold text-[#123B80] dark:text-blue-300 mt-0.5">
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Activities & Weekly Work */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-extrabold text-[#16A34A] dark:text-emerald-400">Hoạt động Đội mới nhất</h3>
            <button type="button" onClick={() => setActiveRoute('events')} className="btn-raised-white px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer">
              Quản lý
            </button>
          </div>
          <div className="space-y-3">
            {latestActivities.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Chưa có hoạt động nào.</p>
            ) : (
              latestActivities.map((act) => (
                <div key={act.id} className="pb-2.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{act.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {act.date} · {act.location} ·{' '}
                    <span className={act.status === 'completed' ? 'text-[#16A34A] font-semibold' : 'text-[#2563EB] font-semibold'}>
                      {act.status === 'completed' ? 'Đã hoàn thành' : act.status === 'ongoing' ? 'Đang triển khai' : 'Sắp diễn ra'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Weekly Schedule & Notices */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-extrabold text-[#EA580C] dark:text-orange-400">Công việc & Nhắc việc đến hạn</h3>
            <button type="button" onClick={() => setActiveRoute('tpt-notebook')} className="btn-raised-white px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer">
              Sổ TPT
            </button>
          </div>
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div key={n.id} className="p-2.5 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40">
                <div className="text-xs font-bold text-[#D71920]">{n.title}</div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{n.message}</p>
              </div>
            ))}
            {weekTasks.map((t) => (
              <div key={t.id} className="pb-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                <div className="flex justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">{t.title}</span>
                  <span className="font-mono-num text-[#123B80] dark:text-blue-300 shrink-0">{t.progress}%</span>
                </div>
                <div className="text-[11px] text-slate-500">Hạn: {t.dueDate || 'Theo kế hoạch'} · {t.assignee}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Highlight Photo Gallery */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-extrabold text-[#2563EB] dark:text-sky-400">Thư viện ảnh nổi bật</h3>
            <button type="button" onClick={() => setActiveRoute('photo-gallery')} className="btn-raised-white px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer">
              Thư viện
            </button>
          </div>
          {galleryPhotos.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">Chưa có ảnh minh chứng.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {galleryPhotos.map((photo) => (
                <div key={photo.id} className="flex items-center gap-3">
                  <div className="w-20 h-14 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    <img
                      src={isSafeImageUrl(photo.imageUrl) ? photo.imageUrl : APP_ASSETS.galleryGreenSchool}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">
                      {photo.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{photo.albumName || photo.date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
