import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Eye,
  HeartHandshake,
  Image as ImageIcon,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { makeId, useApp } from '../../context/AppContext';
import { APP_ASSETS, isSafeImageUrl } from '../../config/assets';
import { STANDARD_MOVEMENTS } from '../../data/demoSeed';
import {
  Achievement,
  AchievementType,
  ActivityEvent,
  ActivityType,
  DocumentItem,
  DocumentType,
  WorkPlan,
} from '../../types/domain';
import { hasPermission } from '../../utils/analytics';

// ==================== 1. CHƯƠNG TRÌNH CÔNG TÁC ĐỘI ====================
export const TeamProgramView: React.FC = () => {
  const { state, activeSchoolYearId, upsertWorkPlan, deleteWorkPlan, currentUser, notify, askConfirm } = useApp();
  const canEdit = hasPermission(currentUser?.role || 'sao_do', 'manage_plans');

  const activeYear = state.schoolYears.find((y) => y.id === activeSchoolYearId);
  const targets = useMemo(
    () =>
      state.workPlans.filter(
        (w) => w.schoolYearId === activeSchoolYearId && w.planType === 'program_target'
      ),
    [state.workPlans, activeSchoolYearId]
  );

  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('Tổng phụ trách & Chi đội');
  const [dueDate, setDueDate] = useState('');
  const [progress, setProgress] = useState(50);
  const [content, setContent] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Vui lòng nhập tên chỉ tiêu / nhiệm vụ trọng tâm.', 'error');
      return;
    }
    await upsertWorkPlan({
      id: makeId('wp'),
      planType: 'program_target',
      title: title.trim(),
      periodLabel: `Chỉ tiêu ${targets.length + 1}`,
      assignee: assignee.trim(),
      dueDate,
      progress: Number(progress),
      status: progress >= 100 ? 'completed' : progress > 0 ? 'in_progress' : 'planned',
      content: content.trim(),
      evidenceNote: '',
      schoolYearId: activeSchoolYearId,
    });
    setTitle('');
    setContent('');
    notify('Đã thêm chỉ tiêu vào Chương trình công tác Đội.', 'success');
  };

  const updateProgress = async (w: WorkPlan, nextVal: number) => {
    await upsertWorkPlan({
      ...w,
      progress: nextVal,
      status: nextVal >= 100 ? 'completed' : nextVal > 0 ? 'in_progress' : 'planned',
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-[#123B80] to-[#2563EB] text-white rounded-2xl p-6">
        <div className="text-xs font-bold text-[#FFD54F]">CHỦ ĐỀ NĂM HỌC {activeYear?.name || state.school.currentSchoolYear}</div>
        <h2 className="text-lg sm:text-xl font-extrabold mt-1">
          {activeYear?.theme || 'Thiếu nhi Thường Xuân – Kết nối, Chuyển đổi số, Sáng tạo, Tiến bước'}
        </h2>
      </div>

      {canEdit && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold">Thêm chỉ tiêu / chương trình trọng tâm</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Tên chỉ tiêu / nhiệm vụ *" className="sm:col-span-2 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Người phụ trách" className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
            <input value={content} onChange={(e) => setContent(e.target.value)} placeholder="Nội dung giải pháp thực hiện & minh chứng" className="sm:col-span-3 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold h-[38px]">
              + Thêm chỉ tiêu
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {targets.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
            Chưa có chỉ tiêu nào trong chương trình công tác Đội năm học này.
          </div>
        ) : (
          targets.map((w) => (
            <div key={w.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-slate-500">{w.periodLabel} · Phụ trách: {w.assignee} · Hạn: {w.dueDate || 'Cuối năm'}</div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{w.title}</h3>
                  {w.content && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{w.content}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold font-mono-num text-[#123B80] dark:text-blue-300">{w.progress}%</span>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        askConfirm({
                          title: 'Xóa chỉ tiêu',
                          message: `Xóa chỉ tiêu "${w.title}"?`,
                          danger: true,
                          onConfirm: () => deleteWorkPlan(w.id),
                        })
                      }
                      aria-label={`Xóa ${w.title}`}
                      className="p-1.5 text-[#D71920] hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1 h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-[#16A34A] rounded-full transition-all" style={{ width: `${w.progress}%` }} />
                </div>
                {canEdit && (
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={w.progress}
                    aria-label={`Cập nhật tiến độ ${w.title}`}
                    onChange={(e) => updateProgress(w, Number(e.target.value))}
                    className="w-28 accent-[#123B80]"
                  />
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ==================== 2. HOẠT ĐỘNG, PHONG TRÀO, SỰ KIỆN, LỊCH, CHÀO CỜ, RÈN LUYỆN ====================
export const ActivitiesModuleView: React.FC<{
  mode: ActivityType;
  heading: string;
  subtitle: string;
}> = ({ mode, heading, subtitle }) => {
  const { state, activeSchoolYearId, upsertActivity, deleteActivity, askConfirm, notify, currentUser } = useApp();
  const canEdit = hasPermission(currentUser?.role || 'sao_do', 'manage_activities');

  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ActivityEvent | null>(null);
  const [viewing, setViewing] = useState<ActivityEvent | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('Sân trường Tiểu học Thường Xuân');
  const [participants, setParticipants] = useState('Toàn Liên đội');
  const [organizer, setOrganizer] = useState('Tổng phụ trách & BCH Liên đội');
  const [status, setStatus] = useState<'upcoming' | 'ongoing' | 'completed'>('upcoming');
  const [summary, setSummary] = useState('');
  const [script, setScript] = useState('');

  const items = useMemo(() => {
    return state.activities
      .filter((a) => {
        if (a.schoolYearId !== activeSchoolYearId) return false;
        if (mode !== 'calendar' && a.activityType !== mode) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return a.title.toLowerCase().includes(q) || a.location.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.activities, activeSchoolYearId, mode, search]);

  const openNew = (presetTitle = '') => {
    setEditing(null);
    setTitle(presetTitle);
    setDate(new Date().toISOString().slice(0, 10));
    setLocation('Sân trường Tiểu học Thường Xuân');
    setParticipants('Toàn Liên đội');
    setOrganizer('Tổng phụ trách Đội');
    setStatus('upcoming');
    setSummary('');
    setScript('');
    setShowForm(true);
  };

  const openEdit = (a: ActivityEvent) => {
    setEditing(a);
    setTitle(a.title);
    setDate(a.date);
    setLocation(a.location);
    setParticipants(a.participants);
    setOrganizer(a.organizer);
    setStatus(a.status);
    setSummary(a.summary);
    setScript(a.script);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Vui lòng nhập tiêu đề hoạt động.', 'error');
      return;
    }
    const parsedMonth = Number(date.split('-')[1]) || 9;
    await upsertActivity({
      id: editing?.id || makeId('act'),
      activityType: mode === 'calendar' ? 'event' : mode,
      title: title.trim(),
      date,
      month: parsedMonth,
      location: location.trim(),
      participants: participants.trim(),
      organizer: organizer.trim(),
      status,
      summary: summary.trim(),
      script: script.trim(),
      schoolYearId: activeSchoolYearId,
    });
    setShowForm(false);
    notify(editing ? 'Đã cập nhật hoạt động.' : 'Đã thêm hoạt động mới vào lịch Liên đội.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{heading}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm kiếm..." className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-44" />
          </div>
          {canEdit && (
            <button type="button" onClick={() => openNew()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold">
              <Plus className="w-4 h-4" />
              Thêm mới
            </button>
          )}
        </div>
      </div>

      {/* Quick Movement Presets when in Phong trào thiếu nhi */}
      {mode === 'movement' && canEdit && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            Khởi tạo nhanh từ 12 phong trào thiếu nhi chuẩn (hoặc tự tạo phong trào mới):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STANDARD_MOVEMENTS.map((mv) => (
              <button
                key={mv}
                type="button"
                onClick={() => openNew(`Phong trào ${mv}`)}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-[#123B80] hover:text-white transition-colors"
              >
                + {mv}
              </button>
            ))}
          </div>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Tiêu đề / Chủ điểm *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ngày tổ chức</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Địa điểm</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Thành phần tham gia</label>
              <input value={participants} onChange={(e) => setParticipants(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Trạng thái</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as ActivityEvent['status'])} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="upcoming">Sắp diễn ra</option>
                <option value="ongoing">Đang triển khai</option>
                <option value="completed">Đã hoàn thành</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Kế hoạch / Nội dung & Kết quả thực hiện</label>
            <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Kịch bản MC / Chương trình chi tiết / Phân công</label>
            <textarea rows={3} value={script} onChange={(e) => setScript(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700">Hủy</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">Lưu hoạt động</button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
          Chưa có hoạt động nào trong phân hệ này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((a) => (
            <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num text-slate-500 flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    {a.date} · {a.location}
                  </span>
                  <span className={`font-semibold ${a.status === 'completed' ? 'text-[#16A34A]' : a.status === 'ongoing' ? 'text-[#2563EB]' : 'text-amber-600'}`}>
                    {a.status === 'completed' ? 'Đã hoàn thành' : a.status === 'ongoing' ? 'Đang triển khai' : 'Sắp diễn ra'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">{a.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-3">{a.summary}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <button type="button" onClick={() => setViewing(a)} className="text-[#2563EB] font-semibold hover:underline inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  Xem kịch bản & chi tiết
                </button>
                {canEdit && (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => openEdit(a)} aria-label={`Sửa ${a.title}`} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        askConfirm({
                          title: 'Xóa hoạt động',
                          message: `Xóa "${a.title}"?`,
                          danger: true,
                          onConfirm: () => deleteActivity(a.id),
                        })
                      }
                      aria-label={`Xóa ${a.title}`}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-[#D71920]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">{viewing.date} · {viewing.location} · Phụ trách: {viewing.organizer}</div>
                <h3 className="text-base font-bold mt-1">{viewing.title}</h3>
              </div>
              <button type="button" onClick={() => setViewing(null)} aria-label="Đóng"><X className="w-5 h-5" /></button>
            </div>
            <div className="text-xs space-y-2 text-slate-700 dark:text-slate-300">
              <div><strong>Thành phần:</strong> {viewing.participants}</div>
              <div><strong>Tóm tắt kế hoạch:</strong> {viewing.summary || '—'}</div>
              {viewing.script && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 whitespace-pre-line font-normal leading-relaxed">
                  <div className="font-bold mb-1.5 text-[#123B80] dark:text-blue-300">Kịch bản / Nội dung chi tiết:</div>
                  {viewing.script}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 3. GƯƠNG NGƯỜI TỐT VIỆC TỐT & KHEN THƯỞNG (+ GIẤY TUYÊN DƯƠNG) ====================
export const GoodDeedsAndAwardsView: React.FC<{ mode: 'good_deed' | 'awards' }> = ({ mode }) => {
  const { state, activeSchoolYearId, upsertAchievement, deleteAchievement, currentUser, notify, askConfirm } = useApp();
  const role = currentUser?.role || 'sao_do';
  const canCreate = ['admin', 'bgh', 'tpt', 'gvcn', 'bch'].includes(role);
  const canApprove = hasPermission(role, 'approve_achievements');

  const [showForm, setShowForm] = useState(false);
  const [certTarget, setCertTarget] = useState<Achievement | null>(null);

  const [recordType, setRecordType] = useState<AchievementType>(mode === 'good_deed' ? 'good_deed' : 'award_individual');
  const [recipientName, setRecipientName] = useState('');
  const [className, setClassName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [decisionNumber, setDecisionNumber] = useState('');
  const [awardLevel, setAwardLevel] = useState('Cấp Liên đội');

  const items = useMemo(() => {
    return state.achievements.filter((a) => {
      if (a.schoolYearId !== activeSchoolYearId) return false;
      if (mode === 'good_deed') return a.recordType === 'good_deed';
      return a.recordType !== 'good_deed';
    });
  }, [state.achievements, activeSchoolYearId, mode]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !title.trim()) {
      notify('Vui lòng nhập Tên học sinh/tập thể và Nội dung thành tích.', 'error');
      return;
    }
    await upsertAchievement({
      id: makeId('ach'),
      recordType: mode === 'good_deed' ? 'good_deed' : recordType,
      recipientName: recipientName.trim(),
      className: className.trim(),
      title: title.trim(),
      description: description.trim(),
      date,
      decisionNumber: decisionNumber.trim(),
      awardLevel: awardLevel.trim(),
      verifiedBy: currentUser?.displayName || '',
      approvedForDisplay: canApprove,
      schoolYearId: activeSchoolYearId,
    });
    setRecipientName('');
    setTitle('');
    setDescription('');
    setShowForm(false);
    notify(canApprove ? 'Đã lưu và duyệt tuyên dương.' : 'Đã gửi đề xuất tuyên dương chờ TPT duyệt.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            {mode === 'good_deed' ? <HeartHandshake className="w-5 h-5 text-[#D71920]" /> : <Award className="w-5 h-5 text-amber-500" />}
            {mode === 'good_deed' ? 'Gương người tốt, việc tốt' : 'Hồ sơ Khen thưởng & Xuất giấy tuyên dương'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chỉ những gương được Tổng phụ trách/BGH xác nhận duyệt mới hiển thị công khai trong chế độ Trình chiếu Chào cờ.
          </p>
        </div>
        {canCreate && (
          <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D71920] hover:bg-[#b5141a] text-white text-xs font-semibold">
            <Plus className="w-4 h-4" />
            {mode === 'good_deed' ? 'Đề xuất gương việc tốt' : 'Thêm quyết định khen thưởng'}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {mode === 'awards' && (
              <div>
                <label className="block text-xs font-semibold mb-1">Đối tượng</label>
                <select value={recordType} onChange={(e) => setRecordType(e.target.value as AchievementType)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="award_individual">Cá nhân</option>
                  <option value="award_collective">Tập thể lớp / Chi đội</option>
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">Họ tên học sinh / Tập thể *</label>
              <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Lớp / Chi đội</label>
              <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="VD: 4A" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ngày thực hiện / Tuyên dương</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Nội dung việc tốt / Danh hiệu khen thưởng *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Số quyết định / Hình thức</label>
              <input value={decisionNumber} onChange={(e) => setDecisionNumber(e.target.value)} placeholder="VD: QĐ-08/LĐ" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Cấp khen thưởng / Hình thức tuyên dương</label>
              <input value={awardLevel} onChange={(e) => setAwardLevel(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Mô tả chi tiết</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700">Hủy</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">Lưu hồ sơ</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.length === 0 ? (
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
            Chưa có hồ sơ nào trong danh mục này.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#123B80] dark:text-blue-300">
                    {item.recipientName} {item.className ? `· Lớp ${item.className}` : ''}
                  </span>
                  <span className={item.approvedForDisplay ? 'text-[#16A34A] font-semibold' : 'text-amber-600 font-semibold'}>
                    {item.approvedForDisplay ? 'Đã duyệt tuyên dương' : 'Chờ TPT duyệt'}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{item.description}</p>
                <div className="text-[11px] text-slate-500 mt-2">
                  Ngày: {item.date} · {item.awardLevel} {item.decisionNumber ? `· ${item.decisionNumber}` : ''}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCertTarget(item)}
                  className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Xuất Giấy tuyên dương
                </button>
                <div className="flex items-center gap-2">
                  {canApprove && !item.approvedForDisplay && (
                    <button
                      type="button"
                      onClick={() => upsertAchievement({ ...item, approvedForDisplay: true })}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#16A34A] text-xs font-semibold"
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
                          title: 'Xóa hồ sơ tuyên dương',
                          message: `Xóa "${item.recipientName} – ${item.title}"?`,
                          danger: true,
                          onConfirm: () => deleteAchievement(item.id),
                        })
                      }
                      aria-label={`Xóa ${item.recipientName}`}
                      className="p-1 text-[#D71920] hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Printable Certificate Modal */}
      {certTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl print-only-container">
            <div className="no-print flex justify-between items-center mb-4">
              <span className="text-xs font-bold text-slate-500">XEM TRƯỚC GIẤY TUYÊN DƯƠNG (MẪU IN A4 NGANG)</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => window.print()} className="px-4 py-1.5 rounded-lg bg-[#123B80] text-white text-xs font-semibold">
                  <Printer className="w-3.5 h-3.5 inline mr-1" />
                  In / Lưu PDF
                </button>
                <button type="button" onClick={() => setCertTarget(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold">
                  Đóng
                </button>
              </div>
            </div>

            <div className="border-8 border-double border-[#D71920] p-8 text-center bg-amber-50/30 rounded-lg">
              <div className="text-xs font-extrabold tracking-widest text-[#123B80]">
                ĐỘI THIẾU NIÊN TIỀN PHONG HỒ CHÍ MINH
              </div>
              <div className="text-sm font-extrabold text-[#123B80] mt-1">
                {state.school.teamName.toUpperCase()}
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-[#D71920] tracking-wide my-5">
                GIẤY TUYÊN DƯƠNG
              </div>
              <div className="text-sm text-slate-600">Trân trọng tuyên dương:</div>
              <div className="text-2xl font-extrabold text-[#123B80] mt-2">
                {certTarget.recipientName} {certTarget.className ? `– Lớp ${certTarget.className}` : ''}
              </div>
              <div className="text-sm text-slate-700 mt-4 max-w-xl mx-auto leading-relaxed">
                Đã có thành tích xuất sắc: <strong>{certTarget.title}</strong>
                {certTarget.description ? ` (${certTarget.description})` : ''}.
              </div>
              <div className="mt-8 flex justify-between items-end text-xs px-6">
                <div className="text-left text-slate-500">
                  Số QĐ: {certTarget.decisionNumber || '..../LĐ'}<br />
                  Năm học {state.school.currentSchoolYear}
                </div>
                <div className="text-center">
                  <div className="italic">Thường Xuân, ngày {certTarget.date}</div>
                  <div className="font-bold mt-1">TM. BAN CHỈ HUY LIÊN ĐỘI</div>
                  <div className="font-bold">TỔNG PHỤ TRÁCH ĐỘI</div>
                  <div className="mt-8 font-bold text-[#123B80]">{state.school.tptName || '(Ký, ghi rõ họ tên)'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 4. KHO HỒ SƠ, BIÊN BẢN, VĂN BẢN, THƯ VIỆN ẢNH ====================
export const DocumentsAndGalleryView: React.FC<{
  docType: DocumentType;
  heading: string;
  subtitle: string;
}> = ({ docType, heading, subtitle }) => {
  const { state, activeSchoolYearId, upsertDocument, deleteDocumentPermanent, currentUser, notify, askConfirm } = useApp();
  const canEdit = hasPermission(currentUser?.role || 'sao_do', 'manage_documents');

  const [search, setSearch] = useState('');
  const [showTrash, setShowTrash] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [previewImg, setPreviewImg] = useState<DocumentItem | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Kế hoạch');
  const [issuedBy, setIssuedBy] = useState('Liên đội Trường TH Thường Xuân');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [fileFormat, setFileFormat] = useState(docType === 'photo_evidence' ? 'JPG' : 'PDF');
  const [albumName, setAlbumName] = useState('Hoạt động Đội 2026 – 2027');
  const [imageUrl, setImageUrl] = useState(docType === 'photo_evidence' ? APP_ASSETS.galleryGreenSchool : '');
  const [content, setContent] = useState('');

  const items = useMemo(() => {
    return state.documents.filter((d) => {
      if (d.schoolYearId !== activeSchoolYearId) return false;
      if (d.docType !== docType) return false;
      if (Boolean(d.trashed) !== showTrash) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          d.title.toLowerCase().includes(q) ||
          d.code.toLowerCase().includes(q) ||
          d.issuedBy.toLowerCase().includes(q) ||
          d.albumName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.documents, activeSchoolYearId, docType, showTrash, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Vui lòng nhập tiêu đề tài liệu / ảnh minh chứng.', 'error');
      return;
    }
    if (docType === 'photo_evidence' && imageUrl.trim() && !isSafeImageUrl(imageUrl)) {
      notify('Đường dẫn ảnh không hợp lệ (chỉ chấp nhận https:// hoặc ảnh cục bộ an toàn).', 'error');
      return;
    }
    await upsertDocument({
      id: makeId('doc'),
      docType,
      code: code.trim() || `HS-${Date.now().toString().slice(-4)}`,
      title: title.trim(),
      category: category.trim(),
      issuedBy: issuedBy.trim(),
      date,
      fileFormat: fileFormat.trim(),
      albumName: albumName.trim(),
      imageUrl: imageUrl.trim(),
      content: content.trim(),
      trashed: false,
      schoolYearId: activeSchoolYearId,
    });
    setTitle('');
    setCode('');
    setContent('');
    setShowForm(false);
    notify('Đã lưu hồ sơ minh chứng thành công.', 'success');
  };

  const handleSoftDelete = async (docItem: DocumentItem) => {
    await upsertDocument({ ...docItem, trashed: !docItem.trashed });
    notify(docItem.trashed ? 'Đã khôi phục tài liệu từ Thùng rác.' : 'Đã chuyển tài liệu vào Thùng rác.', 'info');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{heading}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Số hiệu, tên, cơ quan..." className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-48" />
          </div>
          <button
            type="button"
            onClick={() => setShowTrash((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
              showTrash ? 'bg-red-50 border-red-300 text-[#D71920]' : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            {showTrash ? 'Đang xem Thùng rác' : 'Thùng rác'}
          </button>
          {canEdit && (
            <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">
              <Plus className="w-4 h-4" />
              {docType === 'photo_evidence' ? 'Thêm ảnh minh chứng' : 'Lưu hồ sơ / văn bản'}
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Số hiệu / Mã hồ sơ</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="VD: 05/KH-LĐ" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Tiêu đề / Chú thích *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Loại / Chủ đề</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Cơ quan ban hành</label>
              <input value={issuedBy} onChange={(e) => setIssuedBy(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ngày ban hành</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            {docType === 'photo_evidence' && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tên Album</label>
                  <input value={albumName} onChange={(e) => setAlbumName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Đường dẫn hình ảnh (URL an toàn)</label>
                  <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                </div>
              </>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Trích yếu nội dung / Nghị quyết / Mô tả minh chứng</label>
            <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700">Hủy</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">Lưu tài liệu</button>
          </div>
        </form>
      )}

      {docType === 'photo_evidence' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
              <ImageIcon className="w-8 h-8 mx-auto mb-2 text-slate-400" />
              Chưa có hình ảnh minh chứng nào.
            </div>
          ) : (
            items.map((img) => (
              <div key={img.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
                <button type="button" onClick={() => setPreviewImg(img)} className="aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={isSafeImageUrl(img.imageUrl) ? img.imageUrl : APP_ASSETS.galleryGreenSchool}
                    alt={img.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform"
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-[#2563EB]">{img.albumName} · {img.date}</div>
                    <h3 className="text-sm font-bold mt-1">{img.title}</h3>
                    {img.content && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{img.content}</p>}
                  </div>
                  {canEdit && (
                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                      <button type="button" onClick={() => handleSoftDelete(img)} className="text-xs text-slate-500 hover:text-[#D71920]">
                        {img.trashed ? 'Khôi phục' : 'Chuyển thùng rác'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4 font-bold">Số hiệu</th>
                  <th className="py-3 px-4 font-bold">Tên hồ sơ / Văn bản</th>
                  <th className="py-3 px-4 font-bold">Loại / Cơ quan</th>
                  <th className="py-3 px-4 font-bold">Ngày</th>
                  <th className="py-3 px-4 font-bold">Định dạng</th>
                  {canEdit && <th className="py-3 px-4 font-bold text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      {showTrash ? 'Thùng rác trống.' : 'Chưa có văn bản hoặc hồ sơ nào.'}
                    </td>
                  </tr>
                ) : (
                  items.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono-num font-semibold text-[#123B80] dark:text-blue-300">{d.code}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">{d.title}</div>
                        {d.content && <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{d.content}</div>}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {d.category} · {d.issuedBy}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-slate-500">{d.date}</td>
                      <td className="py-3 px-4 font-semibold">{d.fileFormat}</td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => handleSoftDelete(d)}
                              aria-label={d.trashed ? 'Khôi phục' : 'Đưa vào thùng rác'}
                              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
                            >
                              {d.trashed ? <RotateCcw className="w-3.5 h-3.5 text-[#16A34A]" /> : <Trash2 className="w-3.5 h-3.5 text-[#D71920]" />}
                            </button>
                            {d.trashed && currentUser?.role === 'admin' && (
                              <button
                                type="button"
                                onClick={() =>
                                  askConfirm({
                                    title: 'Xóa vĩnh viễn',
                                    message: `Xóa vĩnh viễn tài liệu "${d.title}"?`,
                                    danger: true,
                                    onConfirm: () => deleteDocumentPermanent(d.id),
                                  })
                                }
                                className="px-2 py-1 rounded-lg bg-red-50 text-[#D71920] font-semibold"
                              >
                                Xóa hẳn
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {previewImg && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4" onClick={() => setPreviewImg(null)}>
          <div className="max-w-4xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <img
              src={isSafeImageUrl(previewImg.imageUrl) ? previewImg.imageUrl : APP_ASSETS.galleryGreenSchool}
              alt={previewImg.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain bg-slate-950"
            />
            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold">{previewImg.title}</div>
                <div className="text-xs text-slate-500">{previewImg.albumName} · {previewImg.date}</div>
              </div>
              <button type="button" onClick={() => setPreviewImg(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
