import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Medal,
  MonitorPlay,
  Plus,
  Printer,
  ShieldAlert,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { makeId, useApp } from '../../context/AppContext';
import { APP_ASSETS, isSafeImageUrl, resolveEmblemUrl } from '../../config/assets';
import { CompetitionCriterion, CompetitionScore, DutySchedule, ScoreWorkflowStatus } from '../../types/domain';
import { computeClassRankings, hasPermission } from '../../utils/analytics';
import { exportToExcel } from '../../utils/exportUtils';

// ==================== 1. CHẤM ĐIỂM THI ĐUA & CẤU HÌNH TIÊU CHÍ ====================
export const CompetitionScoringView: React.FC = () => {
  const {
    state,
    activeSchoolYearId,
    currentUser,
    upsertCompetitionScore,
    deleteCompetitionScore,
    upsertCriterion,
    deleteCriterion,
    askConfirm,
    notify,
  } = useApp();

  const role = currentUser?.role || 'sao_do';
  const canRecord = hasPermission(role, 'record_scores');
  const canApprove = hasPermission(role, 'approve_scores');
  const canConfigCriteria = hasPermission(role, 'manage_plans');

  const [tab, setTab] = useState<'scores' | 'criteria'>('scores');
  const [weekFilter, setWeekFilter] = useState<number>(4);

  // Score form state
  const yearClasses = useMemo(
    () =>
      state.classes
        .filter((c) => c.schoolYearId === activeSchoolYearId)
        .sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name, 'vi')),
    [state.classes, activeSchoolYearId]
  );

  const [classId, setClassId] = useState('');
  const [weekNumber, setWeekNumber] = useState(4);
  const [month, setMonth] = useState(10);
  const [semester, setSemester] = useState<1 | 2>(1);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [baseScore, setBaseScore] = useState(100);
  const [bonusScore, setBonusScore] = useState(0);
  const [deductionScore, setDeductionScore] = useState(0);
  const [note, setNote] = useState('');

  // Criteria form state
  const [critName, setCritName] = useState('');
  const [critCat, setCritCat] = useState('Nề nếp');
  const [critMax, setCritMax] = useState(10);
  const [critType, setCritType] = useState<'standard' | 'bonus' | 'deduction'>('standard');

  const yearScores = useMemo(
    () =>
      state.competitionScores
        .filter((s) => s.schoolYearId === activeSchoolYearId && (weekFilter === 0 || s.weekNumber === weekFilter))
        .sort((a, b) => b.weekNumber - a.weekNumber || b.totalScore - a.totalScore),
    [state.competitionScores, activeSchoolYearId, weekFilter]
  );

  const yearCriteria = useMemo(
    () => state.competitionCriteria.filter((c) => c.schoolYearId === activeSchoolYearId),
    [state.competitionCriteria, activeSchoolYearId]
  );

  const handleSaveScore = async (e: React.FormEvent, submitStatus: ScoreWorkflowStatus) => {
    e.preventDefault();
    const cls = yearClasses.find((c) => c.id === classId);
    if (!cls) {
      notify('Vui lòng chọn lớp cần chấm điểm.', 'error');
      return;
    }
    const finalStatus: ScoreWorkflowStatus = submitStatus === 'approved' && !canApprove ? 'submitted' : submitStatus;
    const total = Math.max(0, Number(baseScore) + Number(bonusScore) - Number(deductionScore));
    await upsertCompetitionScore({
      id: makeId('sc'),
      classId: cls.id,
      className: cls.name,
      grade: cls.grade,
      weekNumber: Number(weekNumber),
      month: Number(month),
      semester,
      date,
      baseScore: Number(baseScore),
      bonusScore: Number(bonusScore),
      deductionScore: Number(deductionScore),
      totalScore: total,
      note: note.trim(),
      status: finalStatus,
      recordedBy: currentUser?.uid || 'system',
      recorderName: currentUser?.displayName || 'Người chấm',
      schoolYearId: activeSchoolYearId,
    });
    setNote('');
    setBonusScore(0);
    setDeductionScore(0);
    notify(
      finalStatus === 'approved'
        ? `Đã chấm và duyệt điểm lớp ${cls.name} (${total} điểm).`
        : `Đã lưu phiếu chấm điểm lớp ${cls.name} (${total} điểm) gửi TPT duyệt.`,
      'success'
    );
  };

  const handleApproveScore = async (s: CompetitionScore) => {
    if (!canApprove) return;
    await upsertCompetitionScore({ ...s, status: 'approved' });
    notify(`Đã duyệt điểm thi đua lớp ${s.className} (Tuần ${s.weekNumber}).`, 'success');
  };

  const handleAddCriterion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!critName.trim()) {
      notify('Vui lòng nhập tên tiêu chí thi đua.', 'error');
      return;
    }
    await upsertCriterion({
      id: makeId('crit'),
      name: critName.trim(),
      category: critCat.trim() || 'Chung',
      maxScore: Number(critMax),
      type: critType,
      active: true,
      schoolYearId: activeSchoolYearId,
    });
    setCritName('');
    notify('Đã thêm tiêu chí thi đua mới.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Privacy reminder */}
      <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-2xl p-4 flex items-start gap-3 text-xs text-blue-900 dark:text-blue-200">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#2563EB]" />
        <div>
          <strong>Nguyên tắc chấm điểm văn minh & bảo vệ học sinh:</strong> Chỉ ghi nhận nhận xét theo tập thể lớp và tiêu chí thi đua chung. Tuyệt đối <strong>không công khai họ tên cá nhân học sinh vi phạm</strong> trong phiếu chấm điểm hay bảng xếp hạng.
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('scores')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'scores' ? 'bg-[#123B80] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Phiếu chấm điểm thi đua
          </button>
          <button
            type="button"
            onClick={() => setTab('criteria')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'criteria' ? 'bg-[#123B80] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Cấu hình tiêu chí ({yearCriteria.length})
          </button>
        </div>

        {tab === 'scores' && (
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="score-week-filter" className="font-semibold">Xem tuần:</label>
            <select
              id="score-week-filter"
              value={weekFilter}
              onChange={(e) => setWeekFilter(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value={0}>Tất cả các tuần</option>
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>Tuần {w}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {tab === 'scores' ? (
        <>
          {canRecord && (
            <form
              onSubmit={(e) => handleSaveScore(e, canApprove ? 'approved' : 'submitted')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <h3 className="text-sm font-bold">Ghi nhận điểm thi đua lớp</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div className="col-span-2 sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Chọn lớp *</label>
                  <select value={classId} onChange={(e) => setClassId(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="">-- Chọn lớp --</option>
                    {yearClasses.map((c) => (
                      <option key={c.id} value={c.id}>Lớp {c.name} (Khối {c.grade})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tuần</label>
                  <input type="number" min={1} max={52} value={weekNumber} onChange={(e) => setWeekNumber(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tháng / HK</label>
                  <div className="flex gap-1">
                    <input type="number" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-1/2 px-2 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                    <select value={semester} onChange={(e) => setSemester(Number(e.target.value) as 1 | 2)} className="w-1/2 px-1 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                      <option value={1}>HK1</option>
                      <option value={2}>HK2</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Điểm chuẩn</label>
                  <input type="number" min={0} max={200} value={baseScore} onChange={(e) => setBaseScore(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-[#16A34A]">Điểm cộng (+)</label>
                  <input type="number" min={0} max={200} value={bonusScore} onChange={(e) => setBonusScore(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-[#D71920]">Điểm trừ (-)</label>
                  <input type="number" min={0} max={200} value={deductionScore} onChange={(e) => setDeductionScore(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Nhận xét tập thể & minh chứng (không ghi tên cá nhân HS vi phạm)</label>
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Xếp hàng ngay ngắn, vệ sinh bồn hoa sạch đẹp..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Ngày chấm</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-sm font-bold text-[#123B80] dark:text-blue-300 font-mono-num">
                  Tổng điểm dự kiến: {Math.max(0, Number(baseScore) + Number(bonusScore) - Number(deductionScore))} điểm
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleSaveScore(e, 'submitted')}
                    className="px-4 py-2 rounded-xl border border-[#123B80] text-[#123B80] dark:text-blue-300 text-xs font-semibold"
                  >
                    Gửi TPT duyệt
                  </button>
                  {canApprove && (
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-xs font-semibold"
                    >
                      Lưu & Duyệt ngay
                    </button>
                  )}
                </div>
              </div>
            </form>
          )}

          {/* Scores Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 font-bold">Tuần / Ngày</th>
                    <th className="py-3 px-4 font-bold">Lớp</th>
                    <th className="py-3 px-4 font-bold text-right">Chuẩn</th>
                    <th className="py-3 px-4 font-bold text-right">Cộng</th>
                    <th className="py-3 px-4 font-bold text-right">Trừ</th>
                    <th className="py-3 px-4 font-bold text-right">Tổng điểm</th>
                    <th className="py-3 px-4 font-bold">Nhận xét & Người ghi</th>
                    <th className="py-3 px-4 font-bold">Trạng thái</th>
                    <th className="py-3 px-4 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {yearScores.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-500">Chưa có phiếu chấm điểm thi đua cho tuần này.</td>
                    </tr>
                  ) : (
                    yearScores.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono-num">
                          <div className="font-bold">Tuần {s.weekNumber}</div>
                          <div className="text-[11px] text-slate-500">{s.date}</div>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">Lớp {s.className}</td>
                        <td className="py-3 px-4 text-right font-mono-num">{s.baseScore}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#16A34A]">+{s.bonusScore}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#D71920]">-{s.deductionScore}</td>
                        <td className="py-3 px-4 text-right font-extrabold font-mono-num text-[#123B80] dark:text-blue-300">
                          {s.totalScore}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="truncate">{s.note || '—'}</div>
                          <div className="text-[11px] text-slate-400">Ghi nhận: {s.recorderName}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold">
                          <span className={s.status === 'approved' ? 'text-[#16A34A]' : 'text-amber-600'}>
                            {s.status === 'approved' ? 'Đã duyệt' : s.status === 'submitted' ? 'Chờ duyệt' : 'Nháp'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            {canApprove && s.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleApproveScore(s)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-[#16A34A] font-semibold text-[11px]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                                Duyệt
                              </button>
                            )}
                            {canApprove && (
                              <button
                                type="button"
                                onClick={() =>
                                  askConfirm({
                                    title: 'Xóa phiếu chấm điểm',
                                    message: `Xóa điểm thi đua lớp ${s.className} Tuần ${s.weekNumber}?`,
                                    danger: true,
                                    onConfirm: () => deleteCompetitionScore(s.id),
                                  })
                                }
                                aria-label={`Xóa điểm lớp ${s.className}`}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-[#D71920]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          {canConfigCriteria && (
            <form onSubmit={handleAddCriterion} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Tên tiêu chí thi đua *</label>
                <input value={critName} onChange={(e) => setCritName(e.target.value)} required placeholder="VD: Múa hát sân trường đúng giờ" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nhóm tiêu chí</label>
                <input value={critCat} onChange={(e) => setCritCat(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Loại & Điểm tối đa</label>
                <div className="flex gap-1.5">
                  <select value={critType} onChange={(e) => setCritType(e.target.value as CompetitionCriterion['type'])} className="w-2/3 px-2 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <option value="standard">Chuẩn</option>
                    <option value="bonus">Điểm cộng</option>
                    <option value="deduction">Điểm trừ</option>
                  </select>
                  <input type="number" min={1} max={100} value={critMax} onChange={(e) => setCritMax(Number(e.target.value))} className="w-1/3 px-2 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                </div>
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold h-[38px]">
                + Thêm tiêu chí
              </button>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4 font-bold">Tiêu chí</th>
                  <th className="py-3 px-4 font-bold">Nhóm</th>
                  <th className="py-3 px-4 font-bold">Loại</th>
                  <th className="py-3 px-4 font-bold text-right">Điểm tối đa</th>
                  {canConfigCriteria && <th className="py-3 px-4 font-bold text-right">Xóa</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {yearCriteria.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-semibold">{c.name}</td>
                    <td className="py-3 px-4 text-slate-500">{c.category}</td>
                    <td className="py-3 px-4 font-semibold">
                      <span className={c.type === 'bonus' ? 'text-[#16A34A]' : c.type === 'deduction' ? 'text-[#D71920]' : 'text-[#123B80] dark:text-blue-300'}>
                        {c.type === 'bonus' ? 'Điểm cộng' : c.type === 'deduction' ? 'Điểm trừ' : 'Điểm chuẩn'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">{c.maxScore}</td>
                    {canConfigCriteria && (
                      <td className="py-3 px-4 text-right">
                        <button type="button" onClick={() => deleteCriterion(c.id)} aria-label={`Xóa tiêu chí ${c.name}`} className="p-1 text-[#D71920] hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 2. SỔ THEO DÕI SAO ĐỎ ====================
export const RedStarLogView: React.FC = () => {
  const { state, activeSchoolYearId, upsertDutySchedule, deleteDutySchedule, currentUser, notify, setActiveRoute } = useApp();
  const canEdit = ['admin', 'bgh', 'tpt', 'bch'].includes(currentUser?.role || '');

  const [weekNumber, setWeekNumber] = useState(4);
  const [shift, setShift] = useState('Ca sáng (6h45 – 7h15)');
  const [area, setArea] = useState('');
  const [dutyTeam, setDutyTeam] = useState('');
  const [targetClasses, setTargetClasses] = useState('');

  const schedules = useMemo(
    () =>
      state.dutySchedules
        .filter((d) => d.schoolYearId === activeSchoolYearId)
        .sort((a, b) => b.weekNumber - a.weekNumber),
    [state.dutySchedules, activeSchoolYearId]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!area.trim() || !dutyTeam.trim()) {
      notify('Vui lòng nhập Khu vực trực và Nhóm Sao đỏ trực.', 'error');
      return;
    }
    await upsertDutySchedule({
      id: makeId('duty'),
      weekNumber: Number(weekNumber),
      shift: shift.trim(),
      area: area.trim(),
      dutyTeam: dutyTeam.trim(),
      targetClasses: targetClasses.trim(),
      status: 'scheduled',
      schoolYearId: activeSchoolYearId,
    });
    setArea('');
    setDutyTeam('');
    setTargetClasses('');
    notify('Đã thêm lịch phân công trực Sao đỏ.', 'success');
  };

  const toggleStatus = async (item: DutySchedule) => {
    await upsertDutySchedule({
      ...item,
      status: item.status === 'completed' ? 'scheduled' : 'completed',
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">Sổ phân công & theo dõi Đội Sao đỏ</h2>
          <p className="text-xs text-slate-500 mt-0.5">Phân công ca trực, khu vực phụ trách và liên kết trực tiếp với phiếu chấm điểm thi đua gửi TPT duyệt.</p>
        </div>
        <button
          type="button"
          onClick={() => setActiveRoute('scoring')}
          className="px-4 py-2 rounded-xl bg-[#D71920] hover:bg-[#b8141a] text-white text-xs font-semibold"
        >
          Mở phiếu chấm điểm thi đua
        </button>
      </div>

      {canEdit && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">Tuần trực</label>
            <input type="number" min={1} max={52} value={weekNumber} onChange={(e) => setWeekNumber(Number(e.target.value))} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Ca trực</label>
            <input value={shift} onChange={(e) => setShift(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Khu vực phân công *</label>
            <input value={area} onChange={(e) => setArea(e.target.value)} required placeholder="VD: Cổng trường, Hành lang A" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Nhóm Sao đỏ *</label>
            <input value={dutyTeam} onChange={(e) => setDutyTeam(e.target.value)} required placeholder="VD: Nhóm Sao đỏ 5A" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold h-[38px]">
            <Plus className="w-4 h-4 inline mr-1" />
            Phân công
          </button>
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold mb-1">Phạm vi lớp theo dõi</label>
            <input value={targetClasses} onChange={(e) => setTargetClasses(e.target.value)} placeholder="VD: Khối 1, Khối 2" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schedules.length === 0 ? (
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
            Chưa có lịch trực Sao đỏ trong năm học này.
          </div>
        ) : (
          schedules.map((d) => (
            <div key={d.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#D71920]">Tuần {d.weekNumber} · {d.shift}</div>
                <h3 className="text-sm font-bold mt-1">{d.dutyTeam}</h3>
                <p className="text-xs text-slate-500 mt-1">Khu vực: {d.area}</p>
                {d.targetClasses && <p className="text-xs text-slate-500">Theo dõi: {d.targetClasses}</p>}
              </div>
              <div className="flex flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => toggleStatus(d)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    d.status === 'completed'
                      ? 'bg-emerald-50 text-[#16A34A]'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {d.status === 'completed' ? 'Đã hoàn thành ca' : 'Đang trực'}
                </button>
                {canEdit && (
                  <button type="button" onClick={() => deleteDutySchedule(d.id)} aria-label="Xóa ca trực" className="text-xs text-slate-400 hover:text-[#D71920]">
                    Xóa
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ==================== 3. BẢNG XẾP HẠNG THI ĐUA + TRÌNH CHIẾU CHÀO CỜ 16:9 ====================
export const CompetitionRankingsView: React.FC = () => {
  const { state, activeSchoolYearId, currentUser, upsertCompetitionScore, notify } = useApp();
  const canApprove = hasPermission(currentUser?.role || 'sao_do', 'approve_scores');

  const [periodMode, setPeriodMode] = useState<'week' | 'month' | 'semester' | 'year'>('year');
  const [selectedWeek, setSelectedWeek] = useState<number>(3);
  const [selectedMonth, setSelectedMonth] = useState<number>(9);
  const [selectedSemester, setSelectedSemester] = useState<'1' | '2'>('1');
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [onlyApproved, setOnlyApproved] = useState<boolean>(false);
  const [presenting, setPresenting] = useState<boolean>(false);

  const filters = useMemo(
    () => ({
      schoolYearId: activeSchoolYearId,
      weekNumber: periodMode === 'week' ? selectedWeek : ('all' as const),
      month: periodMode === 'month' ? selectedMonth : ('all' as const),
      semester: periodMode === 'semester' ? selectedSemester : ('all' as const),
      grade: gradeFilter,
    }),
    [activeSchoolYearId, periodMode, selectedWeek, selectedMonth, selectedSemester, gradeFilter]
  );

  const rankings = useMemo(
    () => computeClassRankings(state.classes, state.competitionScores, filters, onlyApproved),
    [state.classes, state.competitionScores, filters, onlyApproved]
  );

  const pendingCount = useMemo(
    () =>
      state.competitionScores.filter(
        (s) => s.schoolYearId === activeSchoolYearId && s.status !== 'approved'
      ).length,
    [state.competitionScores, activeSchoolYearId]
  );

  const handleApproveAllPending = async () => {
    const pending = state.competitionScores.filter(
      (s) => s.schoolYearId === activeSchoolYearId && s.status !== 'approved'
    );
    for (const s of pending) {
      await upsertCompetitionScore({ ...s, status: 'approved' });
    }
    notify(`Tổng phụ trách đã xác nhận phê duyệt ${pending.length} phiếu điểm thi đua để công bố chính thức!`, 'success');
  };

  const handleExport = () => {
    exportToExcel(
      rankings.map((r) => ({
        'Hạng': r.rank,
        'Lớp': r.className,
        'Khối': r.grade,
        'GVCN': r.homeroomTeacher,
        'Điểm chuẩn': r.baseScore,
        'Điểm cộng': r.bonusScore,
        'Điểm trừ': r.deductionScore,
        'Tổng điểm': r.totalScore,
        'Số tuần': r.entriesCount,
      })),
      'BangXepHangThiDua',
      'Bang_Xep_Hang_Thi_Dua_TH_Thuong_Xuan.xlsx'
    );
  };

  const periodTitle =
    periodMode === 'week'
      ? `TUẦN ${selectedWeek}`
      : periodMode === 'month'
      ? `THÁNG ${selectedMonth}`
      : periodMode === 'semester'
      ? `HỌC KỲ ${selectedSemester}`
      : `CẢ NĂM HỌC ${state.school.currentSchoolYear}`;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(
              [
                ['week', 'Theo tuần'],
                ['month', 'Theo tháng'],
                ['semester', 'Học kỳ'],
                ['year', 'Năm học'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setPeriodMode(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  periodMode === k ? 'bg-white dark:bg-slate-900 text-[#123B80] dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {periodMode === 'week' && (
            <select value={selectedWeek} onChange={(e) => setSelectedWeek(Number(e.target.value))} className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>Tuần {w}</option>
              ))}
            </select>
          )}
          {periodMode === 'month' && (
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              {[9, 10, 11, 12, 1, 2, 3, 4, 5].map((m) => (
                <option key={m} value={m}>Tháng {m}</option>
              ))}
            </select>
          )}
          {periodMode === 'semester' && (
            <select value={selectedSemester} onChange={(e) => setSelectedSemester(e.target.value as '1' | '2')} className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <option value="1">Học kỳ I</option>
              <option value="2">Học kỳ II</option>
            </select>
          )}
          <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))} className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <option value="all">Toàn trường</option>
            {[1, 2, 3, 4, 5].map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 ml-1">
            <input type="checkbox" checked={onlyApproved} onChange={(e) => setOnlyApproved(e.target.checked)} />
            Chỉ tính điểm đã duyệt
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {canApprove && pendingCount > 0 && (
            <button
              type="button"
              onClick={handleApproveAllPending}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Xác nhận công bố ({pendingCount} phiếu)
            </button>
          )}
          <button type="button" onClick={handleExport} className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700">
            Xuất Excel
          </button>
          <button type="button" onClick={() => window.print()} className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700">
            <Printer className="w-3.5 h-3.5 inline mr-1" />
            In / PDF
          </button>
          <button
            type="button"
            onClick={() => setPresenting(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D71920] hover:bg-[#b8141a] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <MonitorPlay className="w-4 h-4" />
            Trình chiếu Chào cờ (16:9)
          </button>
        </div>
      </div>

      {/* Top 3 Podium */}
      {rankings.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {rankings.slice(0, 3).map((r, idx) => {
            const styles = [
              { bg: 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700', medal: 'text-amber-500', title: 'HẠNG NHẤT · CÚP VÀNG' },
              { bg: 'bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700', medal: 'text-slate-400', title: 'HẠNG NHÌ · HUY CHƯƠNG BẠC' },
              { bg: 'bg-orange-50 dark:bg-orange-950/30 border-orange-300 dark:border-orange-800', medal: 'text-orange-500', title: 'HẠNG BA · HUY CHƯƠNG ĐỒNG' },
            ][idx];
            return (
              <div key={r.classId} className={`border rounded-2xl p-5 flex items-center justify-between gap-4 ${styles.bg}`}>
                <div>
                  <div className="text-[11px] font-extrabold tracking-wide text-slate-600 dark:text-slate-300">
                    {styles.title}
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    Lớp {r.className}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Khối {r.grade} · {r.homeroomTeacher}
                  </div>
                  <div className="text-lg font-extrabold font-mono-num text-[#123B80] dark:text-blue-300 mt-2">
                    {r.totalScore} điểm
                  </div>
                </div>
                {idx === 0 ? (
                  <Trophy className={`w-12 h-12 shrink-0 ${styles.medal}`} />
                ) : (
                  <Medal className={`w-12 h-12 shrink-0 ${styles.medal}`} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Full Rankings Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 font-bold">Xếp hạng</th>
                <th className="py-3 px-4 font-bold">Lớp</th>
                <th className="py-3 px-4 font-bold">Khối</th>
                <th className="py-3 px-4 font-bold">Giáo viên chủ nhiệm</th>
                <th className="py-3 px-4 font-bold text-right">Điểm chuẩn</th>
                <th className="py-3 px-4 font-bold text-right">Điểm cộng</th>
                <th className="py-3 px-4 font-bold text-right">Điểm trừ</th>
                <th className="py-3 px-4 font-bold text-right">Tổng điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rankings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">Chưa có dữ liệu xếp hạng thi đua.</td>
                </tr>
              ) : (
                rankings.map((r) => (
                  <tr key={r.classId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-extrabold font-mono-num">#{r.rank}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">Lớp {r.className}</td>
                    <td className="py-3 px-4">Khối {r.grade}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.homeroomTeacher}</td>
                    <td className="py-3 px-4 text-right font-mono-num">{r.baseScore}</td>
                    <td className="py-3 px-4 text-right font-mono-num text-[#16A34A]">+{r.bonusScore}</td>
                    <td className="py-3 px-4 text-right font-mono-num text-[#D71920]">-{r.deductionScore}</td>
                    <td className="py-3 px-4 text-right font-extrabold font-mono-num text-sm text-[#123B80] dark:text-blue-300">
                      {r.totalScore}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fullscreen 16:9 Flag-Salute Presentation Overlay */}
      {presenting && (
        <FlagSalutePresentation
          periodTitle={periodTitle}
          rankings={rankings}
          onClose={() => setPresenting(false)}
        />
      )}
    </div>
  );
};

// ==================== 4. TRÌNH CHIẾU THI ĐUA GIỜ CHÀO CỜ (16:9 TOÀN MÀN HÌNH) ====================
const FlagSalutePresentation: React.FC<{
  periodTitle: string;
  rankings: ReturnType<typeof computeClassRankings>;
  onClose: () => void;
}> = ({ periodTitle, rankings, onClose }) => {
  const { state, activeSchoolYearId } = useApp();
  const [slide, setSlide] = useState(0);

  const approvedGoodDeeds = state.achievements.filter(
    (a) => a.schoolYearId === activeSchoolYearId && a.approvedForDisplay
  );
  const photos = state.documents.filter(
    (d) => d.schoolYearId === activeSchoolYearId && d.docType === 'photo_evidence' && !d.trashed
  );
  const notifications = state.notifications.filter((n) => n.schoolYearId === activeSchoolYearId);

  const totalSlides = 4;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setSlide((s) => (s + 1) % totalSlides);
      if (e.key === 'ArrowLeft') setSlide((s) => (s - 1 + totalSlides) % totalSlides);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const logoSrc = resolveEmblemUrl(state.school.logoUrl);

  return (
    <div
      role="dialog"
      aria-label="Trình chiếu thi đua giờ chào cờ toàn màn hình"
      className="fixed inset-0 z-[100] bg-gradient-to-br from-[#0B2350] via-[#123B80] to-[#1D4ED8] text-white flex flex-col justify-between p-6 sm:p-10 overflow-y-auto"
    >
      {/* Top Presentation Header */}
      <div className="flex items-center justify-between gap-4 border-b border-white/20 pb-4">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-white p-1.5 border-[3px] border-[#FFD54F] shadow-lg shrink-0 flex items-center justify-center">
            <img
              src={logoSrc}
              alt="Huy hiệu Đội TNTP Hồ Chí Minh"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="text-sm font-bold text-[#FFD54F] tracking-wider">
              ĐỘI TNTP HỒ CHÍ MINH · {state.school.teamName.toUpperCase()}
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              TỔNG KẾT THI ĐUA CHÀO CỜ – {periodTitle}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold cursor-pointer"
        >
          <X className="w-5 h-5" />
          Thoát trình chiếu (ESC)
        </button>
      </div>

      {/* Main 16:9 Slide Viewport */}
      <div className="flex-1 flex items-center justify-center py-8 max-w-6xl w-full mx-auto">
        {slide === 0 && (
          <div className="w-full space-y-8">
            <h2 className="text-center text-3xl sm:text-4xl font-extrabold text-[#FFD54F]">
              VINH DANH TOP 3 TẬP THỂ XUẤT SẮC NHẤT
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {rankings.slice(0, 3).map((r, i) => (
                <div
                  key={r.classId}
                  className={`rounded-3xl p-8 text-center border-2 ${
                    i === 0
                      ? 'bg-[#FFD54F]/20 border-[#FFD54F] scale-105'
                      : 'bg-white/10 border-white/25'
                  }`}
                >
                  <div className="flex justify-center mb-4">
                    {i === 0 ? (
                      <Trophy className="w-16 h-16 text-[#FFD54F]" />
                    ) : (
                      <Medal className={`w-16 h-16 ${i === 1 ? 'text-slate-200' : 'text-orange-300'}`} />
                    )}
                  </div>
                  <div className="text-sm font-extrabold tracking-wider text-[#FFD54F]">
                    {i === 0 ? 'GIẢI NHẤT' : i === 1 ? 'GIẢI NHÌ' : 'GIẢI BA'}
                  </div>
                  <div className="text-4xl font-extrabold mt-2">LỚP {r.className}</div>
                  <div className="text-base text-blue-100 mt-1">GVCN: {r.homeroomTeacher}</div>
                  <div className="text-3xl font-extrabold font-mono-num text-[#FFD54F] mt-4">
                    {r.totalScore} ĐIỂM
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="w-full space-y-6">
            <h2 className="text-center text-3xl font-extrabold text-[#FFD54F]">
              BẢNG XẾP HẠNG THI ĐUA CÁC LỚP
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {rankings.slice(0, 10).map((r) => (
                <div
                  key={r.classId}
                  className="bg-white/10 border border-white/20 rounded-2xl px-6 py-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-2xl font-extrabold font-mono-num text-[#FFD54F] w-10">
                      #{r.rank}
                    </span>
                    <div>
                      <div className="text-xl font-extrabold">Lớp {r.className}</div>
                      <div className="text-sm text-blue-100">{r.homeroomTeacher}</div>
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num">{r.totalScore} đ</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {slide === 2 && (
          <div className="w-full space-y-6">
            <h2 className="text-center text-3xl sm:text-4xl font-extrabold text-[#FFD54F] flex items-center justify-center gap-3">
              <HeartHandshake className="w-10 h-10" />
              TUYÊN DƯƠNG GƯƠNG NGƯỜI TỐT, VIỆC TỐT
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {approvedGoodDeeds.length === 0 ? (
                <p className="col-span-2 text-center text-xl text-blue-100">
                  Chưa có gương việc tốt được duyệt công bố tuần này.
                </p>
              ) : (
                approvedGoodDeeds.slice(0, 4).map((g) => (
                  <div key={g.id} className="bg-white/12 border border-white/25 rounded-3xl p-6">
                    <div className="text-2xl font-extrabold text-[#FFD54F]">
                      {g.recipientName} – Lớp {g.className}
                    </div>
                    <div className="text-xl font-bold mt-2">{g.title}</div>
                    <p className="text-base text-blue-100 mt-2 leading-relaxed">{g.description}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {slide === 3 && (
          <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h2 className="text-3xl font-extrabold text-[#FFD54F]">
                THÔNG BÁO & NHIỆM VỤ TUẦN MỚI
              </h2>
              {notifications.length === 0 ? (
                <p className="text-lg text-blue-100">Thực hiện tốt nề nếp, thi đua học tốt – chăm ngoan!</p>
              ) : (
                notifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="bg-white/12 border border-white/20 rounded-2xl p-5">
                    <div className="text-xl font-bold text-[#FFD54F]">{n.title}</div>
                    <p className="text-base text-blue-100 mt-1">{n.message}</p>
                  </div>
                ))
              )}
            </div>
            <div className="grid grid-cols-1 gap-4">
              {(photos.length > 0 ? photos.slice(0, 2) : [{ id: 'p0', title: state.school.slogan, imageUrl: APP_ASSETS.bannerPhoto }]).map((p) => (
                <div key={p.id} className="rounded-2xl overflow-hidden border-2 border-white/30 bg-[#0d2759]">
                  <img
                    src={isSafeImageUrl(p.imageUrl) ? p.imageUrl : APP_ASSETS.bannerPhoto}
                    alt={p.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-48 object-cover"
                  />
                  <div className="px-4 py-2.5 text-sm font-semibold">{p.title}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Slide Controls */}
      <div className="flex items-center justify-between border-t border-white/20 pt-4">
        <div className="text-sm font-medium text-blue-100">{state.school.slogan}</div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSlide((s) => (s - 1 + totalSlides) % totalSlides)}
            aria-label="Trang trình chiếu trước"
            className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold font-mono-num">
            Trang {slide + 1} / {totalSlides}
          </span>
          <button
            type="button"
            onClick={() => setSlide((s) => (s + 1) % totalSlides)}
            aria-label="Trang trình chiếu tiếp theo"
            className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
