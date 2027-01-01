import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { makeId, useApp } from '../../context/AppContext';
import { ClassRoom, TeamStructureItem, TeamStructureType, WorkPlan, WorkPlanType } from '../../types/domain';
import { exportToExcel, exportToWordDocument } from '../../utils/exportUtils';
import { hasPermission } from '../../utils/analytics';

// ==================== 1. SỔ CÔNG TÁC TỔNG PHỤ TRÁCH ĐỘI ====================
export const TptNotebookView: React.FC = () => {
  const { state, activeSchoolYearId, upsertWorkPlan, deleteWorkPlan, askConfirm, notify, currentUser } = useApp();
  const canEdit = hasPermission(currentUser?.role || 'sao_do', 'manage_plans');
  const [tab, setTab] = useState<WorkPlanType | 'all'>('all');
  const [editing, setEditing] = useState<WorkPlan | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [planType, setPlanType] = useState<WorkPlanType>('tpt_week');
  const [periodLabel, setPeriodLabel] = useState('');
  const [assignee, setAssignee] = useState(state.school.tptName || 'Tổng phụ trách Đội');
  const [dueDate, setDueDate] = useState('');
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'planned' | 'in_progress' | 'completed'>('planned');
  const [content, setContent] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');

  const items = useMemo(
    () =>
      state.workPlans.filter(
        (w) =>
          w.schoolYearId === activeSchoolYearId &&
          w.planType !== 'program_target' &&
          (tab === 'all' || w.planType === tab)
      ),
    [state.workPlans, activeSchoolYearId, tab]
  );

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setPlanType(tab === 'all' ? 'tpt_week' : tab);
    setPeriodLabel('');
    setAssignee(state.school.tptName || 'Tổng phụ trách Đội');
    setDueDate('');
    setProgress(0);
    setStatus('planned');
    setContent('');
    setEvidenceNote('');
    setShowForm(true);
  };

  const openEdit = (w: WorkPlan) => {
    setEditing(w);
    setTitle(w.title);
    setPlanType(w.planType);
    setPeriodLabel(w.periodLabel);
    setAssignee(w.assignee);
    setDueDate(w.dueDate);
    setProgress(w.progress);
    setStatus(w.status);
    setContent(w.content);
    setEvidenceNote(w.evidenceNote);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Vui lòng nhập tiêu đề kế hoạch / nhật ký công tác.', 'error');
      return;
    }
    await upsertWorkPlan({
      id: editing?.id || makeId('wp'),
      planType,
      title: title.trim(),
      periodLabel: periodLabel.trim() || 'Năm học hiện hành',
      assignee: assignee.trim(),
      dueDate,
      progress: Number(progress),
      status,
      content: content.trim(),
      evidenceNote: evidenceNote.trim(),
      schoolYearId: activeSchoolYearId,
    });
    setShowForm(false);
    notify(editing ? 'Đã cập nhật mục trong Sổ công tác TPT.' : 'Đã thêm nội dung vào Sổ công tác TPT.', 'success');
  };

  const handleExportWord = () => {
    const body = items
      .map(
        (w, idx) =>
          `${idx + 1}. [${w.periodLabel}] ${w.title}\n   - Phụ trách: ${w.assignee} | Hạn: ${w.dueDate || '—'} | Tiến độ: ${w.progress}%\n   - Nội dung: ${w.content}\n   - Minh chứng: ${w.evidenceNote || '—'}`
      )
      .join('\n\n');
    exportToWordDocument(
      'SỔ CÔNG TÁC TỔNG PHỤ TRÁCH ĐỘI',
      `Tổng phụ trách Đội: ${state.school.tptName || '(Chưa khai báo)'}\n\n${body || 'Chưa có nội dung ghi chép.'}`,
      {
        teamName: state.school.teamName,
        address: state.school.address,
        schoolYear: state.school.currentSchoolYear,
      },
      'So_Cong_Tac_TPT_Doi_TH_Thuong_Xuan.doc'
    );
  };

  const tabOptions: { id: WorkPlanType | 'all'; label: string }[] = [
    { id: 'all', label: 'Tất cả sổ sách' },
    { id: 'tpt_year', label: 'Kế hoạch năm' },
    { id: 'tpt_semester', label: 'Kế hoạch học kỳ' },
    { id: 'tpt_month', label: 'Kế hoạch tháng' },
    { id: 'tpt_week', label: 'Kế hoạch tuần' },
    { id: 'tpt_log', label: 'Nhật ký công tác' },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Sổ công tác Tổng phụ trách Đội
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổng phụ trách: <strong>{state.school.tptName || 'Chưa khai báo trong Cài đặt'}</strong> · {items.length} mục đã lưu
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" />
            In sổ
          </button>
          <button
            type="button"
            onClick={handleExportWord}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Xuất Word (.doc)
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Thêm kế hoạch / nhật ký
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 w-fit">
        {tabOptions.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#123B80] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
        >
          <h3 className="text-sm font-bold">{editing ? 'Cập nhật sổ công tác' : 'Thêm mục sổ công tác mới'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1">Tiêu đề *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phân loại</label>
              <select value={planType} onChange={(e) => setPlanType(e.target.value as WorkPlanType)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="tpt_year">Kế hoạch năm</option>
                <option value="tpt_semester">Kế hoạch học kỳ</option>
                <option value="tpt_month">Kế hoạch tháng</option>
                <option value="tpt_week">Kế hoạch tuần</option>
                <option value="tpt_log">Nhật ký công tác</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Thời kỳ (Tuần/Tháng/HK)</label>
              <input value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} placeholder="VD: Tuần 5 / Tháng 10" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Hạn hoàn thành</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Trạng thái & Tiến độ ({progress}%)</label>
              <div className="flex gap-2">
                <select value={status} onChange={(e) => setStatus(e.target.value as WorkPlan['status'])} className="flex-1 px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="planned">Chưa hoàn thành</option>
                  <option value="in_progress">Đang thực hiện</option>
                  <option value="completed">Đã hoàn thành</option>
                </select>
                <input type="number" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-20 px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Nội dung công việc chi tiết</label>
            <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Ghi chú & Minh chứng đính kèm</label>
            <input value={evidenceNote} onChange={(e) => setEvidenceNote(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700">
              Hủy
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">
              Lưu sổ công tác
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-sm text-slate-500">Chưa có kế hoạch hoặc nhật ký nào trong mục này.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((w) => (
            <div key={w.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {w.periodLabel} · Phụ trách: {w.assignee} · Hạn: {w.dueDate || '—'} ·{' '}
                    <span className={w.status === 'completed' ? 'text-[#16A34A] font-semibold' : 'text-[#2563EB] font-semibold'}>
                      {w.status === 'completed' ? 'Đã hoàn thành' : w.status === 'in_progress' ? 'Đang thực hiện' : 'Chưa hoàn thành'}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">{w.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 whitespace-pre-line">{w.content}</p>
                  {w.evidenceNote && (
                    <p className="text-xs text-slate-500 mt-2">Minh chứng: {w.evidenceNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold font-mono-num text-[#123B80] dark:text-blue-300">
                    {w.progress}%
                  </span>
                  {canEdit && (
                    <>
                      <button type="button" onClick={() => openEdit(w)} aria-label={`Sửa ${w.title}`} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askConfirm({
                            title: 'Xác nhận xóa mục sổ công tác',
                            message: `Bạn có chắc chắn muốn xóa "${w.title}"?`,
                            danger: true,
                            onConfirm: () => deleteWorkPlan(w.id),
                          })
                        }
                        aria-label={`Xóa ${w.title}`}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-[#D71920]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== 2. HỒ SƠ LIÊN ĐỘI ====================
export const TeamProfileView: React.FC = () => {
  const { state, activeSchoolYearId, setActiveRoute } = useApp();
  const supervisors = state.teamStructure.filter(
    (t) => t.schoolYearId === activeSchoolYearId && t.recordType === 'phu_trach'
  );
  const executives = state.teamStructure.filter(
    (t) => t.schoolYearId === activeSchoolYearId && t.recordType === 'bch_lien_doi'
  );
  const yearClasses = state.classes.filter((c) => c.schoolYearId === activeSchoolYearId);
  const collectiveAwards = state.achievements.filter(
    (a) => a.schoolYearId === activeSchoolYearId && a.recordType === 'award_collective'
  );
  const summary = state.school.officialSummary;
  const chiDoiGrades = summary?.gradeBreakdown.filter((g) => g.grade >= 4) || [];
  const nhiDongGrades = summary?.gradeBreakdown.filter((g) => g.grade <= 3) || [];

  return (
    <div className="space-y-5">
      {/* 1. Thông tin chung nhà trường & Liên đội */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-[#D71920] tracking-wide">
              HỒ SƠ CHÍNH THỨC · NĂM HỌC {state.school.currentSchoolYear}
            </div>
            <h2 className="text-xl font-extrabold text-[#123B80] dark:text-blue-300 mt-0.5">
              {state.school.teamName}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {state.school.name} · Cấp học: {state.school.educationLevel || 'Tiểu học'} · Địa chỉ: {state.school.address}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveRoute('settings')}
            className="px-3.5 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold cursor-pointer"
          >
            Chỉnh sửa thông tin đơn vị
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div className="text-xs text-slate-500">Hiệu trưởng nhà trường</div>
            <div className="font-bold mt-1 text-slate-900 dark:text-white">
              {state.school.principalName || 'Chưa khai báo'}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div className="text-xs text-slate-500">Phó Hiệu trưởng</div>
            <div className="font-bold mt-1 text-slate-900 dark:text-white">
              {state.school.vicePrincipals || 'Chưa khai báo'}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div className="text-xs text-slate-500">Tổng CB, giáo viên, nhân viên</div>
            <div className="font-bold font-mono-num mt-1 text-slate-900 dark:text-white">
              {state.school.totalStaff ? `${state.school.totalStaff} người` : 'Chưa khai báo'}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div className="text-xs text-slate-500">Số điểm trường</div>
            <div className="font-bold font-mono-num mt-1 text-slate-900 dark:text-white">
              {state.school.totalCampuses
                ? `${String(state.school.totalCampuses).padStart(2, '0')} điểm trường`
                : `${state.campuses.length} điểm trường`}
            </div>
          </div>
        </div>

        {/* 2. Thông tin Tổng phụ trách Đội */}
        <div className="p-5 rounded-2xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-extrabold text-[#123B80] dark:text-blue-300">
              Thông tin Tổng phụ trách Đội
            </h3>
            <span className="text-xs font-semibold text-[#D71920]">{state.school.slogan}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block">Họ và tên</span>
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                {state.school.tptName || 'Chưa khai báo'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Chức vụ</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {state.school.tptPosition || 'Giáo viên – Tổng phụ trách Đội'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Trình độ chuyên môn</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {state.school.tptQualification || 'Chưa khai báo'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Số điện thoại</span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                {state.school.tptPhone || 'Chưa khai báo'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Email công vụ</span>
              <span className="font-semibold text-[#2563EB] dark:text-blue-300 break-all">
                {state.school.tptEmail || 'Chưa khai báo'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Đơn vị công tác</span>
              <span className="font-semibold text-slate-900 dark:text-white">{state.school.name}</span>
            </div>
          </div>
          {state.school.tptDuty && (
            <div className="mt-3 pt-3 border-t border-blue-200/60 dark:border-blue-900/40 text-xs text-slate-700 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">Nhiệm vụ:</strong> {state.school.tptDuty}
            </div>
          )}
        </div>
      </div>

      {/* 3. Quy mô tổ chức Đội và lớp Nhi đồng */}
      {summary && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Quy mô tổ chức Đội và lớp Nhi đồng toàn Liên đội (Năm học {state.school.currentSchoolYear})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Phụ trách Chi đội: {state.school.branchSupervisorsNote || 'GVCN khối 4, 5'} · Phụ trách lớp Nhi đồng: {state.school.pioneerSupervisorsNote || 'GVCN khối 1, 2, 3'}
            </p>
          </div>

          {/* 4.3 Tổng hợp quy mô */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Tổng học sinh toàn trường', val: summary.totalStudents, accent: 'text-[#2563EB]' },
              { label: 'Tổng số lớp toàn trường', val: summary.totalClasses, accent: 'text-[#123B80] dark:text-blue-300' },
              { label: 'Tổng số đội viên', val: summary.totalTeamMembers, accent: 'text-[#D71920]' },
              { label: 'Tổng số nhi đồng', val: summary.totalYoungPioneers, accent: 'text-amber-600 dark:text-amber-400' },
              { label: 'Tổng số Chi đội (K4–5)', val: summary.totalBranches, accent: 'text-[#123B80] dark:text-blue-300' },
              { label: 'Lớp Nhi đồng (K1–3)', val: summary.totalYoungPioneerClasses, accent: 'text-[#16A34A]' },
              { label: 'BCH Liên đội', val: summary.totalExecutiveBoard, accent: 'text-[#D71920]' },
              { label: 'BCH Chi đội', val: summary.totalBranchExecutiveBoard, accent: 'text-indigo-600 dark:text-indigo-400' },
              { label: 'Phụ trách Sao nhi đồng', val: summary.totalStarSupervisors, accent: 'text-yellow-600 dark:text-yellow-400' },
              { label: 'Điểm trường', val: state.school.totalCampuses || 3, accent: 'text-teal-600 dark:text-teal-400' },
            ].map((item) => (
              <div key={item.label} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">{item.label}</div>
                <div className={`text-xl font-extrabold font-mono-num mt-1 ${item.accent}`}>
                  {item.val.toLocaleString('vi-VN')}
                </div>
              </div>
            ))}
          </div>

          {/* 4.1 & 4.2 Bảng chi tiết theo khối */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-red-50/70 dark:bg-red-950/30 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-[#D71920]">
                Tổ chức Chi đội (Khối 4 – Khối 5)
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                    <th className="py-2.5 px-4 font-semibold">Khối lớp</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Số lớp</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Số Chi đội</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Số đội viên</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {chiDoiGrades.map((g) => (
                    <tr key={g.grade}>
                      <td className="py-2.5 px-4 font-semibold">Khối {g.grade}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num">{g.classes}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num">{g.branches}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num font-bold text-[#D71920]">{g.teamMembers}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 dark:bg-slate-800/60 font-bold">
                    <td className="py-2.5 px-4">Tổng cộng (Chi đội)</td>
                    <td className="py-2.5 px-4 text-right font-mono-num">{summary.totalBranches}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num">{summary.totalBranches}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-[#D71920]">
                      {summary.totalTeamMembers} (toàn Liên đội)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-amber-50/80 dark:bg-amber-950/30 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-amber-800 dark:text-amber-300">
                Tổ chức lớp Nhi đồng (Khối 1 – Khối 3)
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 border-b border-slate-100 dark:border-slate-800">
                    <th className="py-2.5 px-4 font-semibold">Khối lớp</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Số lớp Nhi đồng</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Số nhi đồng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {nhiDongGrades.map((g) => (
                    <tr key={g.grade}>
                      <td className="py-2.5 px-4 font-semibold">Khối {g.grade}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num">{g.classes}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num font-bold text-amber-600 dark:text-amber-400">
                        {g.youngPioneers}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 dark:bg-slate-800/60 font-bold">
                    <td className="py-2.5 px-4">Tổng cộng (Lớp Nhi đồng)</td>
                    <td className="py-2.5 px-4 text-right font-mono-num">{summary.totalYoungPioneerClasses}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-amber-700 dark:text-amber-300">
                      {summary.totalYoungPioneers} (toàn Liên đội)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. Khái quát tình hình tổ chức và hoạt động */}
      {state.school.overviewText && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3">
            Khái quát tình hình tổ chức và hoạt động Liên đội
          </h3>
          <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {state.school.overviewText}
          </div>
        </div>
      )}

      {/* 5. Organizational Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold mb-4">Sơ đồ tổ chức Liên đội Trường Tiểu học Thường Xuân</h3>
        <div className="flex flex-col items-center space-y-4">
          <div className="px-6 py-3 rounded-xl bg-[#123B80] text-white text-center text-xs">
            <div className="font-bold">CHI BỘ, BAN GIÁM HIỆU & HỘI ĐỒNG ĐỘI XÃ THƯỜNG XUÂN</div>
            <div className="text-[11px] text-blue-100 mt-0.5">
              Hiệu trưởng: {state.school.principalName || '—'} · PHT: {state.school.vicePrincipals || '—'}
            </div>
          </div>
          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700" />
          <div className="px-6 py-3 rounded-xl bg-[#D71920] text-white text-center font-bold text-xs">
            TỔNG PHỤ TRÁCH ĐỘI: {state.school.tptName || '(Chưa khai báo)'}
          </div>
          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
              <div className="text-xs font-bold text-[#123B80] dark:text-blue-300">Ban Chỉ huy Liên đội</div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">
                {summary ? summary.totalExecutiveBoard : executives.length}
              </div>
              <div className="text-[11px] text-slate-500">đội viên đương nhiệm</div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
              <div className="text-xs font-bold text-[#123B80] dark:text-blue-300">Các Chi đội (Khối 4 – 5)</div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">
                {summary ? summary.totalBranches : yearClasses.filter((c) => c.isTeamBranch).length}
              </div>
              <div className="text-[11px] text-slate-500">chi đội trực thuộc ({summary?.totalTeamMembers ?? 0} đội viên)</div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
              <div className="text-xs font-bold text-[#123B80] dark:text-blue-300">Lớp Nhi đồng & Sao (Khối 1 – 3)</div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">
                {summary ? summary.totalYoungPioneerClasses : yearClasses.filter((c) => !c.isTeamBranch).length}
              </div>
              <div className="text-[11px] text-slate-500">lớp nhi đồng · {summary?.totalStarSupervisors ?? 0} phụ trách Sao</div>
            </div>
          </div>
        </div>
      </div>

      {/* Supervisors & Collective Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-3">Danh sách Phụ trách Đội</h3>
          {supervisors.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa khai báo danh sách phụ trách Đội.</p>
          ) : (
            <div className="space-y-2.5">
              {supervisors.map((s) => (
                <div key={s.id} className="pb-2.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold">{s.title}</div>
                  <div className="text-[11px] text-slate-500">{s.leaderName} · {s.subtitle}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-3">Thành tích tập thể Liên đội</h3>
          {collectiveAwards.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có thành tích tập thể được ghi nhận.</p>
          ) : (
            <div className="space-y-2.5">
              {collectiveAwards.map((a) => (
                <div key={a.id} className="pb-2.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold text-[#D71920]">{a.title}</div>
                  <div className="text-[11px] text-slate-500">{a.recipientName} · {a.awardLevel} · {a.date}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 3. QUẢN LÝ ĐIỂM TRƯỜNG ====================
export const CampusesView: React.FC = () => {
  const { state, upsertCampus, deleteCampus, askConfirm, notify, currentUser } = useApp();
  const canEdit = hasPermission(currentUser?.role || 'sao_do', 'manage_classes');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [inCharge, setInCharge] = useState('');
  const [isMain, setIsMain] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify('Vui lòng nhập tên điểm trường.', 'error');
      return;
    }
    await upsertCampus({
      id: makeId('cp'),
      name: name.trim(),
      address: address.trim(),
      inCharge: inCharge.trim(),
      isMain,
    });
    setName('');
    setAddress('');
    setInCharge('');
    setIsMain(false);
    notify('Đã thêm điểm trường mới.', 'success');
  };

  return (
    <div className="space-y-5">
      {canEdit && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="text-sm font-bold mb-3">Thêm điểm trường mới (linh hoạt, không cố định số lượng)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên điểm trường *" required className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Địa chỉ / Thôn bản" className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input value={inCharge} onChange={(e) => setInCharge(e.target.value)} placeholder="Người phụ trách điểm trường" className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold">
              + Thêm điểm trường
            </button>
          </div>
          <label className="mt-2.5 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input type="checkbox" checked={isMain} onChange={(e) => setIsMain(e.target.checked)} />
            Đặt làm điểm trường trung tâm (Khu chính)
          </label>
        </form>
      )}

      {state.campuses.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Chưa khai báo điểm trường nào. Hãy thêm điểm trường phù hợp với thực tế nhà trường.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.campuses.map((cp) => (
            <div key={cp.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="text-xs font-semibold text-[#2563EB] mb-1">
                  {cp.isMain ? 'Điểm trường trung tâm' : 'Điểm trường trực thuộc'}
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{cp.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{cp.address || 'Chưa cập nhật địa chỉ'}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Phụ trách: {cp.inCharge || '—'}
                </p>
              </div>
              {canEdit && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      askConfirm({
                        title: 'Xóa điểm trường',
                        message: `Xác nhận xóa "${cp.name}"?`,
                        danger: true,
                        onConfirm: () => deleteCampus(cp.id),
                      })
                    }
                    className="text-xs text-[#D71920] font-semibold hover:underline"
                  >
                    Xóa điểm trường
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== 4. QUẢN LÝ LỚP HỌC (KHỐI 1 - 5) ====================
export const ClassesView: React.FC = () => {
  const {
    state,
    activeSchoolYearId,
    upsertClass,
    deleteClass,
    askConfirm,
    notify,
    currentUser,
    setActiveRoute,
  } = useApp();
  const canEdit = hasPermission(currentUser?.role || 'sao_do', 'manage_classes');

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ClassRoom | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [homeroomTeacher, setHomeroomTeacher] = useState('');
  const [campusName, setCampusName] = useState(state.campuses[0]?.name || 'Khu trung tâm');
  const [isTeamBranch, setIsTeamBranch] = useState(false);
  const [branchName, setBranchName] = useState('');

  const yearClasses = useMemo(() => {
    return state.classes
      .filter((c) => {
        if (c.schoolYearId !== activeSchoolYearId) return false;
        if (gradeFilter !== 'all' && c.grade !== gradeFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            c.name.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q) ||
            c.homeroomTeacher.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name, 'vi'));
  }, [state.classes, activeSchoolYearId, gradeFilter, search]);

  const classStatsMap = useMemo(() => {
    const map = new Map<string, { total: number; male: number; female: number; doiVien: number; nhiDong: number }>();
    for (const st of state.students) {
      if (st.schoolYearId !== activeSchoolYearId || st.archived) continue;
      const cur = map.get(st.classId) || { total: 0, male: 0, female: 0, doiVien: 0, nhiDong: 0 };
      cur.total += 1;
      if (st.gender === 'Nam') cur.male += 1;
      else cur.female += 1;
      if (st.memberStatus === 'doi_vien') cur.doiVien += 1;
      if (st.memberStatus === 'nhi_dong') cur.nhiDong += 1;
      map.set(st.classId, cur);
    }
    return map;
  }, [state.students, activeSchoolYearId]);

  const openNew = () => {
    setEditing(null);
    setCode('');
    setName('');
    setGrade(3);
    setHomeroomTeacher('');
    setCampusName(state.campuses[0]?.name || 'Khu trung tâm');
    setIsTeamBranch(true);
    setBranchName('');
    setShowForm(true);
  };

  const openEdit = (cls: ClassRoom) => {
    setEditing(cls);
    setCode(cls.code);
    setName(cls.name);
    setGrade(cls.grade);
    setHomeroomTeacher(cls.homeroomTeacher);
    setCampusName(cls.campusName);
    setIsTeamBranch(cls.isTeamBranch);
    setBranchName(cls.branchName);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !homeroomTeacher.trim()) {
      notify('Vui lòng nhập đầy đủ Tên lớp và Giáo viên chủ nhiệm.', 'error');
      return;
    }
    const cleanName = name.trim().toUpperCase();
    await upsertClass({
      id: editing?.id || makeId('cls'),
      code: (code.trim() || cleanName).toUpperCase(),
      name: cleanName,
      grade,
      homeroomTeacher: homeroomTeacher.trim(),
      campusId: state.campuses.find((cp) => cp.name === campusName)?.id || '',
      campusName: campusName.trim() || 'Điểm trường chính',
      schoolYearId: activeSchoolYearId,
      isTeamBranch,
      branchName: branchName.trim() || (isTeamBranch ? `Chi đội ${cleanName}` : `Lớp Nhi đồng ${cleanName}`),
    });
    setShowForm(false);
    notify(editing ? `Đã cập nhật lớp ${cleanName}.` : `Đã thêm lớp ${cleanName} thành công.`, 'success');
  };

  const handleExport = () => {
    exportToExcel(
      yearClasses.map((c) => {
        const st = classStatsMap.get(c.id) || { total: 0, male: 0, female: 0, doiVien: 0, nhiDong: 0 };
        return {
          'Mã lớp': c.code,
          'Tên lớp': c.name,
          'Khối': c.grade,
          'Giáo viên chủ nhiệm': c.homeroomTeacher,
          'Sĩ số': st.total,
          'Nam': st.male,
          'Nữ': st.female,
          'Đội viên': st.doiVien,
          'Nhi đồng': st.nhiDong,
          'Điểm trường': c.campusName,
          'Tổ chức Đội': c.branchName,
        };
      }),
      'DanhSachLop',
      'Danh_Sach_Lop_TH_Thuong_Xuan.xlsx'
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm lớp, GVCN..."
              aria-label="Tìm kiếm lớp học"
              className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-52"
            />
          </div>
          <select
            aria-label="Lọc khối lớp"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">Tất cả khối (1–5)</option>
            {[1, 2, 3, 4, 5].map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveRoute('excel-tools')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" />
            Nhập từ Excel
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Xuất Excel
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Thêm lớp học
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold">{editing ? `Sửa thông tin lớp ${editing.name}` : 'Thêm lớp học mới'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tên lớp *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: 3C" required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mã lớp</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Tự lấy theo tên lớp" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Khối lớp *</label>
              <select
                value={grade}
                onChange={(e) => {
                  const g = Number(e.target.value) as 1 | 2 | 3 | 4 | 5;
                  setGrade(g);
                  setIsTeamBranch(g >= 4);
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {[1, 2, 3, 4, 5].map((g) => (
                  <option key={g} value={g}>Khối {g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Giáo viên chủ nhiệm *</label>
              <input value={homeroomTeacher} onChange={(e) => setHomeroomTeacher(e.target.value)} placeholder="Họ và tên GVCN" required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Điểm trường</label>
              <input value={campusName} onChange={(e) => setCampusName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tên Chi đội / Lớp Nhi đồng</label>
              <input value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder="VD: Chi đội 3C" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={isTeamBranch} onChange={(e) => setIsTeamBranch(e.target.checked)} />
            Là Chi đội (lưu ý: trạng thái Đội viên của từng học sinh vẫn phải được xác nhận riêng, không tự gán theo khối)
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700">
              Hủy
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">
              {editing ? 'Lưu thay đổi' : 'Tạo lớp học'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 font-bold">Lớp</th>
                <th className="py-3 px-4 font-bold">Khối</th>
                <th className="py-3 px-4 font-bold">Giáo viên chủ nhiệm</th>
                <th className="py-3 px-4 font-bold">Tổ chức Đội</th>
                <th className="py-3 px-4 font-bold text-right">Sĩ số</th>
                <th className="py-3 px-4 font-bold text-right">Nam / Nữ</th>
                <th className="py-3 px-4 font-bold text-right">Đội viên</th>
                <th className="py-3 px-4 font-bold text-right">Nhi đồng</th>
                <th className="py-3 px-4 font-bold">Điểm trường</th>
                {canEdit && <th className="py-3 px-4 font-bold text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {yearClasses.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    Chưa có lớp học nào trong năm học này. Hãy bấm “Thêm lớp học” hoặc nhập từ Excel.
                  </td>
                </tr>
              ) : (
                yearClasses.map((cls) => {
                  const st = classStatsMap.get(cls.id) || { total: 0, male: 0, female: 0, doiVien: 0, nhiDong: 0 };
                  return (
                    <tr key={cls.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{cls.name}</td>
                      <td className="py-3 px-4 tabular-nums">Khối {cls.grade}</td>
                      <td className="py-3 px-4">{cls.homeroomTeacher}</td>
                      <td className="py-3 px-4 text-[#123B80] dark:text-blue-300 font-medium">{cls.branchName}</td>
                      <td className="py-3 px-4 text-right font-bold font-mono-num">{st.total}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-500">
                        {st.male} / {st.female}
                      </td>
                      <td className="py-3 px-4 text-right font-bold font-mono-num text-[#D71920]">{st.doiVien}</td>
                      <td className="py-3 px-4 text-right font-bold font-mono-num text-amber-600">{st.nhiDong}</td>
                      <td className="py-3 px-4 text-slate-500">{cls.campusName}</td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => openEdit(cls)} aria-label={`Sửa lớp ${cls.name}`} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                askConfirm({
                                  title: `Xóa lớp ${cls.name}`,
                                  message: `Xác nhận xóa lớp ${cls.name} khỏi danh sách năm học?`,
                                  danger: true,
                                  onConfirm: () => deleteClass(cls.id),
                                })
                              }
                              aria-label={`Xóa lớp ${cls.name}`}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-[#D71920]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==================== 5. REUSABLE TEAM STRUCTURE VIEW (CHI ĐỘI, BCH, ĐẠI HỘI, SAO NHI ĐỒNG) ====================
export const TeamStructureModuleView: React.FC<{
  recordType: TeamStructureType;
  heading: string;
  description: string;
  titleLabel: string;
  leaderLabel: string;
  deputyLabel: string;
  supervisorLabel: string;
}> = ({ recordType, heading, description, titleLabel, leaderLabel, deputyLabel, supervisorLabel }) => {
  const { state, activeSchoolYearId, upsertTeamStructure, deleteTeamStructure, askConfirm, notify, currentUser } = useApp();
  const canEdit = hasPermission(currentUser?.role || 'sao_do', 'manage_plans');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TeamStructureItem | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [deputyName, setDeputyName] = useState('');
  const [supervisorName, setSupervisorName] = useState('');
  const [schedule, setSchedule] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('Đang hoạt động');

  // For chi_doi, also show linked classes that are team branches
  const branchClasses = useMemo(
    () => state.classes.filter((c) => c.schoolYearId === activeSchoolYearId && c.isTeamBranch),
    [state.classes, activeSchoolYearId]
  );

  const items = useMemo(
    () => state.teamStructure.filter((t) => t.schoolYearId === activeSchoolYearId && t.recordType === recordType),
    [state.teamStructure, activeSchoolYearId, recordType]
  );

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setLeaderName('');
    setDeputyName('');
    setSupervisorName('');
    setSchedule('');
    setContent('');
    setStatus('Đang hoạt động');
    setShowForm(true);
  };

  const openEdit = (item: TeamStructureItem) => {
    setEditing(item);
    setTitle(item.title);
    setSubtitle(item.subtitle);
    setLeaderName(item.leaderName);
    setDeputyName(item.deputyName);
    setSupervisorName(item.supervisorName);
    setSchedule(item.schedule);
    setContent(item.content);
    setStatus(item.status);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Vui lòng nhập đầy đủ tên hồ sơ.', 'error');
      return;
    }
    await upsertTeamStructure({
      id: editing?.id || makeId('ts'),
      recordType,
      title: title.trim(),
      subtitle: subtitle.trim(),
      leaderName: leaderName.trim(),
      deputyName: deputyName.trim(),
      supervisorName: supervisorName.trim(),
      schedule: schedule.trim(),
      content: content.trim(),
      status: status.trim(),
      schoolYearId: activeSchoolYearId,
    });
    setShowForm(false);
    notify(editing ? 'Đã cập nhật hồ sơ thành công.' : 'Đã thêm hồ sơ mới thành công.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{heading}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Thêm hồ sơ mới
          </button>
        )}
      </div>

      {/* Special summary for Chi đội directly linked to Classes + Students */}
      {recordType === 'chi_doi' && branchClasses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {branchClasses.map((cls) => {
            const members = state.students.filter(
              (s) => s.schoolYearId === activeSchoolYearId && s.classId === cls.id && s.memberStatus === 'doi_vien'
            );
            const leader = members.find((m) => m.teamRole.toLowerCase().includes('chi đội trưởng'));
            return (
              <div key={cls.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-[#D71920]">Khối {cls.grade} · Lớp {cls.name}</span>
                  <span className="text-xs font-bold font-mono-num text-[#123B80] dark:text-blue-300">
                    {members.length} đội viên
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{cls.branchName}</h3>
                <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <div>Phụ trách Chi đội: <strong>{cls.homeroomTeacher}</strong></div>
                  <div>Chi đội trưởng: <strong>{leader?.fullName || 'Chưa phân công trong hồ sơ đội viên'}</strong></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">{titleLabel} *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Đơn vị / Phạm vi / Chủ điểm</label>
              <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{leaderLabel}</label>
              <input value={leaderName} onChange={(e) => setLeaderName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{deputyLabel}</label>
              <input value={deputyName} onChange={(e) => setDeputyName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{supervisorLabel}</label>
              <input value={supervisorName} onChange={(e) => setSupervisorName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Lịch sinh hoạt / Thời gian</label>
              <input value={schedule} onChange={(e) => setSchedule(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Nội dung chi tiết / Nghị quyết / Sổ sinh hoạt</label>
            <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700">Hủy</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">Lưu hồ sơ</button>
          </div>
        </form>
      )}

      {items.length === 0 && recordType !== 'chi_doi' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <p className="text-sm text-slate-500">Chưa có hồ sơ nào được tạo trong phân hệ này.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#2563EB]">{item.subtitle || item.status}</div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{item.title}</h3>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1 shrink-0">
                      <button type="button" onClick={() => openEdit(item)} aria-label={`Sửa ${item.title}`} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askConfirm({
                            title: 'Xác nhận xóa hồ sơ',
                            message: `Xóa "${item.title}"?`,
                            danger: true,
                            onConfirm: () => deleteTeamStructure(item.id),
                          })
                        }
                        aria-label={`Xóa ${item.title}`}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-[#D71920]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {item.leaderName && <div>{leaderLabel}: <strong>{item.leaderName}</strong></div>}
                  {item.deputyName && <div>{deputyLabel}: <strong>{item.deputyName}</strong></div>}
                  {item.supervisorName && <div>{supervisorLabel}: <strong>{item.supervisorName}</strong></div>}
                  {item.schedule && <div>Lịch hoạt động: {item.schedule}</div>}
                </div>
                {item.content && (
                  <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {item.content}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
