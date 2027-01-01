import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Loader2,
  Lock,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Unlock,
  Upload,
} from 'lucide-react';
import { makeId, useApp } from '../../context/AppContext';
import { resolveEmblemUrl } from '../../config/assets';
import {
  AppDatabaseState,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  Student,
  UserRole,
} from '../../types/domain';
import {
  computeDashboardStats,
  generateFactualReportText,
  hasPermission,
  ImportValidationRow,
  validateImportRows,
} from '../../utils/analytics';
import {
  canModifyAccount,
  isValidEmail,
  ManagedAccountRow,
  mergeUsersAndInvites,
  normalizeEmail,
} from '../../utils/accessControl';
import {
  downloadExcelTemplate,
  exportJsonBackup,
  exportToExcel,
  exportToWordDocument,
  parseExcelOrCsvFile,
} from '../../utils/exportUtils';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../../lib/firebase';

const REPORT_TYPES = [
  'Báo cáo công tác Đội tuần',
  'Báo cáo công tác Đội tháng',
  'Báo cáo sơ kết Học kỳ I',
  'Báo cáo tổng kết Học kỳ II',
  'Báo cáo tổng kết năm học',
  'Báo cáo sơ kết phong trào thiếu nhi',
  'Báo cáo thành tích Liên đội',
  'Báo cáo số liệu đội viên, nhi đồng',
  'Báo cáo chất lượng thi đua nề nếp',
  'Báo cáo kết quả chương trình công tác Đội',
];

// ==================== 1. BÁO CÁO TỰ ĐỘNG ====================
export const AutoReportsView: React.FC = () => {
  const { state, activeSchoolYearId, upsertReport, notify } = useApp();
  const [selectedType, setSelectedType] = useState(REPORT_TYPES[0]);
  const [periodLabel, setPeriodLabel] = useState(`Năm học ${state.school.currentSchoolYear}`);
  const [draftText, setDraftText] = useState(() =>
    generateFactualReportText(REPORT_TYPES[0], `Năm học ${state.school.currentSchoolYear}`, state, activeSchoolYearId)
  );

  const handleRegenerate = (nextType = selectedType, nextPeriod = periodLabel) => {
    const generated = generateFactualReportText(nextType, nextPeriod, state, activeSchoolYearId);
    setDraftText(generated);
    notify('Đã tổng hợp lại báo cáo 100% từ cơ sở dữ liệu hiện hành.', 'success');
  };

  const handleSaveReport = async () => {
    await upsertReport({
      id: makeId('rep'),
      reportType: selectedType,
      title: `${selectedType} (${periodLabel})`,
      period: periodLabel,
      content: draftText,
      status: 'draft',
      schoolYearId: activeSchoolYearId,
      createdAt: new Date().toISOString(),
    });
    notify('Đã lưu báo cáo vào kho lưu trữ báo cáo Liên đội.', 'success');
  };

  const handleExportWord = () => {
    exportToWordDocument(
      selectedType,
      draftText,
      {
        teamName: state.school.teamName,
        address: state.school.address,
        schoolYear: state.school.currentSchoolYear,
      },
      `${selectedType.replace(/\s+/g, '_')}.doc`
    );
  };

  const handleExportExcelSummary = () => {
    const kpis = computeDashboardStats(state, { schoolYearId: activeSchoolYearId });
    exportToExcel(
      [
        { 'Chỉ tiêu': 'Tổng số học sinh', 'Số liệu xác nhận': kpis.totalStudents },
        { 'Chỉ tiêu': 'Tổng số lớp', 'Số liệu xác nhận': kpis.totalClasses },
        { 'Chỉ tiêu': 'Tổng số đội viên', 'Số liệu xác nhận': kpis.totalTeamMembers },
        { 'Chỉ tiêu': 'Tổng số nhi đồng', 'Số liệu xác nhận': kpis.totalYoungPioneers },
        { 'Chỉ tiêu': 'Tổng số chi đội', 'Số liệu xác nhận': kpis.totalBranches },
        { 'Chỉ tiêu': 'Tổng số Sao nhi đồng', 'Số liệu xác nhận': kpis.totalStarGroups },
        { 'Chỉ tiêu': 'Hoạt động đã tổ chức', 'Số liệu xác nhận': kpis.completedActivities },
        { 'Chỉ tiêu': 'Đội viên được tuyên dương', 'Số liệu xác nhận': kpis.honoredStudents },
        { 'Chỉ tiêu': 'Hồ sơ & minh chứng', 'Số liệu xác nhận': kpis.totalDocuments },
      ],
      'SoLieuBaoCao',
      'So_Lieu_Bao_Cao_TH_Thuong_Xuan.xlsx'
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Tổng hợp Báo cáo Tự động (Số liệu thực từ CSDL)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mọi số liệu đều được trích xuất tự động từ hồ sơ đã xác nhận, tuyệt đối không tự bịa số liệu hay thành tích.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleSaveReport} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">
              <Save className="w-3.5 h-3.5" />
              Lưu báo cáo
            </button>
            <button type="button" onClick={handleExportWord} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
              Xuất Word (.doc)
            </button>
            <button type="button" onClick={handleExportExcelSummary} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" />
              Xuất Excel
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              <Printer className="w-3.5 h-3.5" />
              In / PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            aria-label="Chọn loại báo cáo"
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              handleRegenerate(e.target.value, periodLabel);
            }}
            className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            {REPORT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            value={periodLabel}
            onChange={(e) => setPeriodLabel(e.target.value)}
            placeholder="Kỳ báo cáo (VD: Tháng 10/2026)"
            className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => handleRegenerate()}
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold"
          >
            Cập nhật số liệu mới nhất
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 print-only-container">
        <label htmlFor="report-editor" className="block text-xs font-bold text-slate-500 mb-2 no-print">
          Xem trước & chỉnh sửa nội dung báo cáo trước khi xuất tệp:
        </label>
        <textarea
          id="report-editor"
          rows={22}
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          className="w-full p-4 text-sm font-mono leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
        />
      </div>
    </div>
  );
};

// ==================== 2. TRỢ LÝ AI LIÊN ĐỘI 4.0 (15 CHỨC NĂNG) ====================
const AI_TASKS = [
  '1. Soạn kế hoạch công tác Đội năm học',
  '2. Soạn kế hoạch tháng và tuần',
  '3. Viết báo cáo tổng kết',
  '4. Soạn kịch bản chào cờ đầu tuần',
  '5. Soạn kịch bản MC sự kiện',
  '6. Viết bài tuyên truyền theo chủ điểm',
  '7. Gợi ý hoạt động trải nghiệm',
  '8. Soạn câu hỏi hội thi (Nghi thức Đội, Rung chuông vàng)',
  '9. Gợi ý nội dung sinh hoạt Sao nhi đồng',
  '10. Phân tích dữ liệu thi đua tổng hợp',
  '11. Soạn thông báo gửi giáo viên và phụ huynh',
  '12. Viết bài giới thiệu gương người tốt, việc tốt',
  '13. Gợi ý ý tưởng chuyển đổi số công tác Đội',
  '14. Tạo nội dung truyền thông cho hoạt động Liên đội',
  '15. Hỗ trợ lập danh mục hồ sơ, minh chứng',
];

export const AiAssistantView: React.FC = () => {
  const { state, mode, activeSchoolYearId, aiStatus, getIdToken, upsertDocument, notify } = useApp();
  const [selectedTask, setSelectedTask] = useState(AI_TASKS[3]);
  const [prompt, setPrompt] = useState(
    'Soạn kịch bản sinh hoạt dưới cờ đầu tuần chủ điểm "An toàn giao thông – Cổng trường em an toàn" cho học sinh tiểu học (thời lượng 35 phút).'
  );
  const [includeAggregateStats, setIncludeAggregateStats] = useState(true);
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const buildAggregateContext = () => {
    if (!includeAggregateStats) return '';
    const kpis = computeDashboardStats(state, { schoolYearId: activeSchoolYearId });
    const off = state.school.officialSummary;
    const scaleLine = off
      ? `Quy mô chính thức: ${off.totalClasses} lớp (${off.totalBranches} Chi đội khối 4–5, ${off.totalYoungPioneerClasses} lớp Nhi đồng khối 1–3), ${off.totalStudents} học sinh (${off.totalTeamMembers} đội viên, ${off.totalYoungPioneers} nhi đồng), ${off.totalExecutiveBoard} BCH Liên đội, ${off.totalStarSupervisors} phụ trách Sao nhi đồng, ${state.school.totalStaff || 71} CB-GV-NV, ${state.school.totalCampuses || 3} điểm trường.`
      : `Số liệu tổng hợp (đã ẩn danh hoàn toàn): ${kpis.totalClasses} lớp (${kpis.totalBranches} chi đội), ${kpis.totalStudents} học sinh (${kpis.totalTeamMembers} đội viên, ${kpis.totalYoungPioneers} nhi đồng), ${kpis.totalStarGroups} Sao nhi đồng.`;
    return [
      `Đơn vị: ${state.school.teamName} – ${state.school.name} (${state.school.address})`,
      `Năm học: ${state.school.currentSchoolYear}`,
      `Ban Giám hiệu: Hiệu trưởng ${state.school.principalName || '—'}, Phó Hiệu trưởng ${state.school.vicePrincipals || '—'}`,
      `Tổng phụ trách Đội: ${state.school.tptName || '—'} (${state.school.tptPosition || 'Giáo viên – Tổng phụ trách Đội'})`,
      scaleLine,
      `Hoạt động đã hoàn thành trong năm học: ${kpis.completedActivities}.`,
    ].join('\n');
  };

  const callAi = async (actionMode: 'generate' | 'rewrite' | 'shorten' | 'expand') => {
    if (!prompt.trim() && !output.trim()) {
      notify('Vui lòng nhập yêu cầu trước khi tạo nội dung.', 'error');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-App-Mode': mode,
      };
      if (mode === 'firebase') {
        const token = await getIdToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          taskTitle: selectedTask,
          actionMode,
          prompt,
          existingDraft: actionMode === 'generate' ? '' : output,
          schoolContext: buildAggregateContext(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Không thể kết nối Trợ lý AI.');
        notify(data?.error || 'Lỗi khi tạo nội dung AI.', 'error');
        return;
      }
      setOutput(data.text || '');
      notify('Trợ lý AI đã hoàn tất bản nháp. Vui lòng rà soát trước khi ban hành.', 'success');
    } catch {
      setErrorMsg('Không thể kết nối máy chủ API Trợ lý AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    notify('Đã sao chép nội dung bản nháp.', 'success');
  };

  const handleSaveToArchive = async () => {
    if (!output.trim()) return;
    await upsertDocument({
      id: makeId('doc'),
      docType: 'archive',
      code: `AI-${Date.now().toString().slice(-4)}`,
      title: `[Bản nháp AI] ${selectedTask}`,
      category: 'Hồ sơ bản nháp AI',
      issuedBy: 'Trợ lý AI Liên đội 4.0 (Chờ duyệt)',
      date: new Date().toISOString().slice(0, 10),
      fileFormat: 'DOC',
      albumName: '',
      imageUrl: '',
      content: output,
      trashed: false,
      schoolYearId: activeSchoolYearId,
    });
    notify('Đã lưu bản nháp vào Kho hồ sơ Liên đội.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-[#123B80] to-[#2563EB] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD54F]">
            <Sparkles className="w-4 h-4" />
            TRỢ LÝ AI LIÊN ĐỘI 4.0
          </div>
          <h2 className="text-xl font-extrabold mt-1">Hỗ trợ nghiệp vụ Tổng phụ trách Đội tiểu học</h2>
          <p className="text-xs text-blue-100 mt-1">
            Mọi nội dung AI tạo chỉ là bản nháp tham khảo. Hệ thống tự động chặn gửi danh sách học sinh, ngày sinh và dữ liệu cá nhân trẻ em.
          </p>
        </div>
      </div>

      {!aiStatus.configured && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Trợ lý AI hiện chưa được kích hoạt trên máy chủ:</strong> Vui lòng liên hệ quản trị viên nhà trường để kích hoạt dịch vụ hỗ trợ soạn thảo.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 15 Task Templates */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5 max-h-[600px] overflow-y-auto">
          <div className="text-xs font-bold text-slate-500 px-2 pb-2">15 nghiệp vụ hỗ trợ công tác Đội</div>
          {AI_TASKS.map((task) => (
            <button
              key={task}
              type="button"
              onClick={() => {
                setSelectedTask(task);
                setPrompt(`Hãy giúp tôi: ${task.replace(/^\d+\.\s*/, '')} cho ${state.school.teamName}, năm học ${state.school.currentSchoolYear}.`);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                selectedTask === task
                  ? 'bg-[#123B80] text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {task}
            </button>
          ))}
        </div>

        {/* Right: Prompt & Output Workspace */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="text-xs font-bold text-[#123B80] dark:text-blue-300">{selectedTask}</div>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Nhập yêu cầu cụ thể (không nhập họ tên/ngày sinh cá nhân học sinh)..."
              className="w-full p-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={includeAggregateStats}
                onChange={(e) => setIncludeAggregateStats(e.target.checked)}
              />
              Đính kèm số liệu tổng hợp ẩn danh của Liên đội (không gửi danh sách cá nhân học sinh)
            </label>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-[#D71920]">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={() => callAi('generate')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#FFD54F]" />}
                Tạo nội dung
              </button>
              <button type="button" disabled={loading || !output} onClick={() => callAi('rewrite')} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40">
                Viết lại
              </button>
              <button type="button" disabled={loading || !output} onClick={() => callAi('shorten')} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40">
                Rút gọn
              </button>
              <button type="button" disabled={loading || !output} onClick={() => callAi('expand')} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40">
                Mở rộng
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Bản nháp kết quả (cần TPT/BGH kiểm duyệt trước khi sử dụng chính thức)
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={!output} onClick={handleCopy} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40">
                  <Copy className="w-3.5 h-3.5" />
                  Sao chép
                </button>
                <button type="button" disabled={!output} onClick={handleSaveToArchive} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40">
                  <Save className="w-3.5 h-3.5" />
                  Lưu vào hồ sơ
                </button>
                <button
                  type="button"
                  disabled={!output}
                  onClick={() =>
                    exportToWordDocument(
                      selectedTask,
                      output,
                      {
                        teamName: state.school.teamName,
                        address: state.school.address,
                        schoolYear: state.school.currentSchoolYear,
                      },
                      'Ban_Nhap_Tro_Ly_AI_Lien_Doi.doc'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold disabled:opacity-40"
                >
                  Xuất Word
                </button>
              </div>
            </div>
            <textarea
              rows={13}
              value={output}
              onChange={(e) => setOutput(e.target.value)}
              placeholder="Nội dung bản nháp từ Trợ lý AI sẽ hiển thị tại đây..."
              className="w-full p-3.5 text-sm leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 3. NHẬP / XUẤT EXCEL 9 BƯỚC ====================
export const ExcelToolsView: React.FC = () => {
  const { state, activeSchoolYearId, upsertClass, bulkAddStudents, upsertCompetitionScore, currentUser, notify } = useApp();
  const [kind, setKind] = useState<'students' | 'classes' | 'scores'>('students');
  const [validatedRows, setValidatedRows] = useState<ImportValidationRow[]>([]);
  const [importSummary, setImportSummary] = useState<{ imported: number; skipped: number } | null>(null);

  const yearClasses = state.classes.filter((c) => c.schoolYearId === activeSchoolYearId);
  const yearStudents = state.students.filter((s) => s.schoolYearId === activeSchoolYearId);

  const runValidation = (rawRows: Record<string, string>[]) => {
    const res = validateImportRows(
      rawRows,
      kind,
      yearClasses.map((c) => c.name),
      yearStudents.map((s) => s.studentCode)
    );
    setValidatedRows(res);
    setImportSummary(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseExcelOrCsvFile(file);
      if (rows.length === 0) {
        notify('Tệp không có dữ liệu hoặc sai định dạng cột.', 'error');
        return;
      }
      runValidation(rows);
      notify(`Đã đọc ${rows.length} dòng dữ liệu để xem trước và kiểm lỗi.`, 'info');
    } catch {
      notify('Không thể đọc tệp Excel/CSV. Vui lòng dùng đúng tệp mẫu.', 'error');
    }
  };

  const handleLoadPreviewSample = () => {
    const sampleClass = yearClasses[0]?.name || '4A';
    if (kind === 'students') {
      runValidation([
        { MaHS: `IMP-${Date.now().toString().slice(-4)}A`, HoTen: 'Học sinh Nhập Mẫu 1', NgaySinh: '2017-04-10', GioiTinh: 'Nữ', Lop: sampleClass, DanToc: 'Kinh', TrangThai: 'doi_vien' },
        { MaHS: yearStudents[0]?.studentCode || 'DUP-01', HoTen: 'Dòng lỗi trùng mã', NgaySinh: '2017-05-01', GioiTinh: 'Nam', Lop: sampleClass, DanToc: 'Kinh', TrangThai: 'doi_vien' },
        { MaHS: `IMP-${Date.now().toString().slice(-4)}B`, HoTen: 'Dòng lỗi sai lớp', NgaySinh: '2017-06-01', GioiTinh: 'Nam', Lop: '9Z', DanToc: 'Kinh', TrangThai: 'nhi_dong' },
      ]);
    } else if (kind === 'classes') {
      runValidation([
        { MaLop: '4C', TenLop: '4C', Khoi: '4', GVCN: 'GVCN Minh họa 4C', DiemTruong: 'Khu trung tâm' },
        { MaLop: '9X', TenLop: '9X', Khoi: '9', GVCN: 'Lỗi khối > 5', DiemTruong: 'Khu trung tâm' },
      ]);
    } else {
      runValidation([
        { Lop: sampleClass, Tuan: '5', Thang: '10', HocKy: '1', Ngay: '2026-10-17', DiemChuan: '100', DiemCong: '10', DiemTru: '0', GhiChu: 'Nhập mẫu tuần 5' },
      ]);
    }
  };

  const handleConfirmImport = async () => {
    const valid = validatedRows.filter((r) => r.valid);
    const skipped = validatedRows.length - valid.length;
    if (valid.length === 0) {
      notify('Không có dòng hợp lệ nào để nhập.', 'error');
      return;
    }

    if (kind === 'classes') {
      for (const r of valid) {
        const g = Number(r.raw['Khoi'] || r.raw['Khối']) as 1 | 2 | 3 | 4 | 5;
        const name = (r.raw['TenLop'] || r.raw['Tên lớp']).toUpperCase();
        await upsertClass({
          id: makeId('cls'),
          code: (r.raw['MaLop'] || r.raw['Mã lớp'] || name).toUpperCase(),
          name,
          grade: g,
          homeroomTeacher: r.raw['GVCN'] || r.raw['Giáo viên chủ nhiệm'],
          campusId: '',
          campusName: r.raw['DiemTruong'] || 'Điểm trường chính',
          schoolYearId: activeSchoolYearId,
          isTeamBranch: g >= 3,
          branchName: r.raw['TenChiDoi'] || (g >= 3 ? `Chi đội ${name}` : `Lớp Nhi đồng ${name}`),
        });
      }
    } else if (kind === 'students') {
      const toAdd: Student[] = valid.map((r) => {
        const className = r.raw['Lop'] || r.raw['Lớp'];
        const cls = yearClasses.find((c) => c.name.toLowerCase() === className.toLowerCase())!;
        const stRaw = r.raw['TrangThai'] || 'chua_xac_dinh';
        const memberStatus = ['doi_vien', 'nhi_dong', 'chua_xac_dinh'].includes(stRaw)
          ? (stRaw as Student['memberStatus'])
          : 'chua_xac_dinh';
        return {
          id: makeId('st'),
          studentCode: (r.raw['MaHS'] || r.raw['Mã học sinh']).toUpperCase(),
          fullName: r.raw['HoTen'] || r.raw['Họ và tên'],
          birthDate: r.raw['NgaySinh'] || '',
          gender: r.raw['GioiTinh'] === 'Nam' ? 'Nam' : 'Nữ',
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          ethnicity: r.raw['DanToc'] || 'Kinh',
          memberStatus,
          admissionStatus: memberStatus === 'doi_vien' ? 'admitted' : 'none',
          admissionDate: '',
          teamRole: r.raw['ChucVu'] || '',
          starGroupName: r.raw['TenSao'] || '',
          trainingResult: '',
          achievements: '',
          notes: 'Nhập từ Excel',
          schoolYearId: activeSchoolYearId,
          archived: false,
        };
      });
      await bulkAddStudents(toAdd);
    } else if (kind === 'scores') {
      for (const r of valid) {
        const className = r.raw['Lop'] || r.raw['Lớp'];
        const cls = yearClasses.find((c) => c.name.toLowerCase() === className.toLowerCase())!;
        const base = Number(r.raw['DiemChuan'] || 100);
        const bonus = Number(r.raw['DiemCong'] || 0);
        const ded = Number(r.raw['DiemTru'] || 0);
        await upsertCompetitionScore({
          id: makeId('sc'),
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          weekNumber: Number(r.raw['Tuan'] || 1),
          month: Number(r.raw['Thang'] || 9),
          semester: Number(r.raw['HocKy']) === 2 ? 2 : 1,
          date: r.raw['Ngay'] || new Date().toISOString().slice(0, 10),
          baseScore: base,
          bonusScore: bonus,
          deductionScore: ded,
          totalScore: Math.max(0, base + bonus - ded),
          note: r.raw['GhiChu'] || '',
          status: 'submitted',
          recordedBy: currentUser?.uid || 'system',
          recorderName: currentUser?.displayName || 'Excel Import',
          schoolYearId: activeSchoolYearId,
        });
      }
    }

    setImportSummary({ imported: valid.length, skipped });
    setValidatedRows([]);
    notify(`Nhập thành công ${valid.length} dòng hợp lệ (bỏ qua ${skipped} dòng lỗi/trùng lặp).`, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold">Nhập / Xuất dữ liệu hàng loạt từ Excel (.xlsx / .csv)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Hỗ trợ kiểm tra trường bắt buộc, phát hiện mã trùng lặp, bỏ qua dòng lỗi và tuyệt đối không ghi đè dữ liệu hiện có một cách âm thầm.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['students', 'Danh sách Học sinh / Đội viên'],
              ['classes', 'Danh sách Lớp học'],
              ['scores', 'Bảng điểm Thi đua'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKind(k);
                setValidatedRows([]);
                setImportSummary(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                kind === k ? 'bg-[#123B80] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <button
            type="button"
            onClick={() => downloadExcelTemplate(kind)}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#2563EB] text-left transition-colors"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#123B80] dark:text-blue-300">
              <Download className="w-4 h-4" />
              Bước 1: Tải tệp mẫu (.xlsx)
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Tải bảng mẫu chuẩn cột tiếng Việt của Liên đội.</p>
          </button>

          <label className="p-4 rounded-xl border border-dashed border-[#2563EB] hover:bg-blue-50/40 dark:hover:bg-blue-950/20 cursor-pointer block">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2563EB]">
              <Upload className="w-4 h-4" />
              Bước 2: Tải tệp Excel / CSV lên
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Chọn tệp .xlsx hoặc .csv để xem trước và kiểm lỗi.</p>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileChange} className="hidden" />
          </label>

          <button
            type="button"
            onClick={handleLoadPreviewSample}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#16A34A] text-left transition-colors"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#16A34A]">
              <FileSpreadsheet className="w-4 h-4" />
              Chạy thử kiểm lỗi dữ liệu mẫu
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Xem trước cách hệ thống phát hiện trùng lặp & dòng lỗi.</p>
          </button>
        </div>
      </div>

      {importSummary && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Kết quả nhập: Thành công <strong>{importSummary.imported}</strong> dòng hợp lệ · Bỏ qua an toàn{' '}
            <strong>{importSummary.skipped}</strong> dòng lỗi / trùng lặp.
          </span>
        </div>
      )}

      {validatedRows.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              Xem trước <strong>{validatedRows.length}</strong> dòng · Hợp lệ:{' '}
              <strong className="text-[#16A34A]">{validatedRows.filter((r) => r.valid).length}</strong> · Lỗi/Trùng:{' '}
              <strong className="text-[#D71920]">{validatedRows.filter((r) => !r.valid).length}</strong>
            </div>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-xs font-semibold"
            >
              Xác nhận nhập các dòng hợp lệ (bỏ qua dòng lỗi)
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2.5 px-4 font-bold">Dòng</th>
                  <th className="py-2.5 px-4 font-bold">Dữ liệu đọc được</th>
                  <th className="py-2.5 px-4 font-bold">Kết quả kiểm tra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {validatedRows.map((row) => (
                  <tr key={row.rowIndex} className={row.valid ? '' : 'bg-red-50/40 dark:bg-red-950/20'}>
                    <td className="py-2.5 px-4 font-mono-num">#{row.rowIndex}</td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {Object.entries(row.raw)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' · ')}
                    </td>
                    <td className="py-2.5 px-4 font-semibold">
                      {row.valid ? (
                        <span className="text-[#16A34A]">Hợp lệ – Sẵn sàng nhập</span>
                      ) : (
                        <span className="text-[#D71920]">{row.errors.join('; ')}</span>
                      )}
                    </td>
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

// ==================== 4. QUẢN LÝ NĂM HỌC ====================
export const SchoolYearsView: React.FC = () => {
  const { state, activeSchoolYearId, setActiveSchoolYearId, upsertSchoolYear, promoteSchoolYear, notify, askConfirm } = useApp();
  const [name, setName] = useState('2028 – 2029');
  const [theme, setTheme] = useState('');
  const [fromYear, setFromYear] = useState(activeSchoolYearId);
  const [toYear, setToYear] = useState(state.schoolYears.find((y) => y.id !== activeSchoolYearId)?.id || '');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = `sy_${name.replace(/[^0-9]/g, '_')}`;
    await upsertSchoolYear({
      id,
      name: name.trim(),
      theme: theme.trim() || `Chủ đề năm học ${name.trim()}`,
      startDate: '',
      endDate: '',
      status: 'upcoming',
    });
    setName('');
    setTheme('');
    notify('Đã khởi tạo năm học mới.', 'success');
  };

  const handlePromote = () => {
    if (!fromYear || !toYear || fromYear === toYear) {
      notify('Vui lòng chọn 2 năm học khác nhau để thực hiện lên lớp hàng loạt.', 'error');
      return;
    }
    askConfirm({
      title: 'Xác nhận chuyển lớp hàng loạt sang năm học mới',
      message: 'Hệ thống sẽ giữ nguyên toàn bộ lịch sử năm cũ, tạo lớp lên khối (1→2, 2→3, 3→4, 4→5), đánh dấu hoàn thành lớp 5 và sao chép tiêu chí thi đua.',
      confirmLabel: 'Thực hiện chuyển năm học',
      onConfirm: async () => {
        const res = await promoteSchoolYear(fromYear, toYear);
        setActiveSchoolYearId(toYear);
        notify(`Hoàn tất chuyển năm học: ${res.promoted} học sinh lên lớp, ${res.graduated} học sinh hoàn thành lớp 5!`, 'success');
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <History className="w-4 h-4 text-[#2563EB]" />
            Khởi tạo năm học mới
          </h2>
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="VD: 2028 – 2029" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <input value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="Chủ đề năm học" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">
            + Khởi tạo năm học
          </button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-[#16A34A]" />
            Chuyển lớp hàng loạt & Sao chép tiêu chí thi đua
          </h2>
          <p className="text-xs text-slate-500">
            Bảo toàn tuyệt đối lịch sử học sinh, đội viên và thành tích năm học cũ.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <select value={fromYear} onChange={(e) => setFromYear(e.target.value)} className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {state.schoolYears.map((y) => (
                <option key={y.id} value={y.id}>Từ NH {y.name}</option>
              ))}
            </select>
            <select value={toYear} onChange={(e) => setToYear(e.target.value)} className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              <option value="">-- Sang năm học --</option>
              {state.schoolYears.map((y) => (
                <option key={y.id} value={y.id}>Sang NH {y.name}</option>
              ))}
            </select>
          </div>
          <button type="button" onClick={handlePromote} className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-xs font-semibold">
            Chuyển lớp & Sao chép cấu hình
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.schoolYears.map((y) => {
          const clsCount = state.classes.filter((c) => c.schoolYearId === y.id).length;
          const stCount = state.students.filter((s) => s.schoolYearId === y.id).length;
          const isCurrent = y.id === activeSchoolYearId;
          return (
            <div key={y.id} className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 ${isCurrent ? 'border-[#2563EB]' : 'border-slate-200 dark:border-slate-800'}`}>
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-[#123B80] dark:text-blue-300">NH {y.name}</span>
                <span className="text-xs font-semibold text-slate-500">
                  {y.status === 'active' ? 'Đang hoạt động' : y.status === 'archived' ? 'Đã lưu trữ' : 'Dự kiến'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{y.theme}</p>
              <div className="mt-3 text-xs font-mono-num text-slate-700 dark:text-slate-300">
                {clsCount} lớp · {stCount} học sinh
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSchoolYearId(y.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    isCurrent ? 'bg-[#123B80] text-white' : 'border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isCurrent ? 'Đang xem năm học này' : 'Tra cứu năm học'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==================== 5. TÀI KHOẢN, PHÂN QUYỀN RBAC & NHẬT KÝ HỆ THỐNG ====================
export const UsersAndRbacView: React.FC = () => {
  const {
    state,
    mode,
    currentUser,
    inviteOrUpdateTeacher,
    updateAccountPermissions,
    revokeAccountAccess,
    activeSchoolYearId,
    askConfirm,
    notify,
  } = useApp();
  const isAdmin = hasPermission(currentUser?.role || 'sao_do', 'manage_users');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('gvcn');
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [editingClassKey, setEditingClassKey] = useState<string | null>(null);
  const [editingClassDraft, setEditingClassDraft] = useState<string[]>([]);

  const yearClasses = useMemo(
    () => state.classes.filter((c) => c.schoolYearId === activeSchoolYearId),
    [state.classes, activeSchoolYearId]
  );

  const managedRows = useMemo(
    () => mergeUsersAndInvites(state.users, state.userInvites || []),
    [state.users, state.userInvites]
  );

  const toggleFormClass = (classId: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const toggleEditClass = (classId: string) => {
    setEditingClassDraft((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const normEmail = normalizeEmail(email);
    if (!displayName.trim() || !isValidEmail(normEmail)) {
      notify('Vui lòng nhập đầy đủ Họ tên và địa chỉ Email Google hợp lệ.', 'error');
      return;
    }
    await inviteOrUpdateTeacher({
      displayName: displayName.trim(),
      email: normEmail,
      role,
      assignedClassIds: role === 'gvcn' ? selectedClassIds : [],
      active: true,
    });
    setDisplayName('');
    setEmail('');
    setSelectedClassIds([]);
    notify(
      mode === 'firebase'
        ? `Đã cấp quyền cho email ${normEmail}. Giáo viên chỉ cần đăng nhập bằng tài khoản Google này trên máy tính hoặc điện thoại để sử dụng ngay.`
        : `Đã thêm tài khoản ${normEmail} vào danh sách phân quyền DEMO.`,
      'success'
    );
  };

  const handleChangeRole = async (row: ManagedAccountRow, nextRole: UserRole) => {
    const check = canModifyAccount({
      actorRole: currentUser?.role || 'sao_do',
      actorUid: currentUser?.uid || '',
      target: row,
      action: 'change_role',
    });
    if (!check.allowed) {
      notify(check.reason || 'Không có quyền thực hiện thao tác này.', 'error');
      return;
    }
    await updateAccountPermissions(
      { uid: row.uid, inviteEmail: row.inviteEmail, displayName: row.displayName, email: row.email },
      { role: nextRole, assignedClassIds: nextRole === 'gvcn' ? row.assignedClassIds : [] }
    );
    notify(`Đã đổi vai trò của ${row.displayName} sang ${ROLE_LABELS[nextRole]}.`, 'success');
  };

  const handleToggleActive = async (row: ManagedAccountRow) => {
    const check = canModifyAccount({
      actorRole: currentUser?.role || 'sao_do',
      actorUid: currentUser?.uid || '',
      target: row,
      action: 'toggle_active',
    });
    if (!check.allowed) {
      notify(check.reason || 'Không thể thay đổi trạng thái tài khoản này.', 'error');
      return;
    }
    const nextActive = !row.active;
    await updateAccountPermissions(
      { uid: row.uid, inviteEmail: row.inviteEmail, displayName: row.displayName, email: row.email },
      { active: nextActive }
    );
    notify(
      nextActive
        ? `Đã mở khóa tài khoản ${row.displayName}.`
        : `Đã tạm khóa tài khoản ${row.displayName}. Người dùng sẽ bị ngắt quyền truy cập dữ liệu nội bộ ngay lập tức.`,
      nextActive ? 'success' : 'info'
    );
  };

  const handleOpenClassEditor = (row: ManagedAccountRow) => {
    setEditingClassKey(row.key);
    setEditingClassDraft(row.assignedClassIds || []);
  };

  const handleSaveClassAssignment = async (row: ManagedAccountRow) => {
    await updateAccountPermissions(
      { uid: row.uid, inviteEmail: row.inviteEmail, displayName: row.displayName, email: row.email },
      { assignedClassIds: editingClassDraft }
    );
    setEditingClassKey(null);
    notify(`Đã cập nhật phân công lớp cho ${row.displayName}.`, 'success');
  };

  return (
    <div className="space-y-5">
      {/* Role matrix */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <h2 className="text-sm font-bold flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
          Ma trận 6 vai trò phân quyền (kiểm tra đồng thời ở Giao diện, Backend API và Firestore Security Rules)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
            <div key={r} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <div className="text-xs font-bold text-[#123B80] dark:text-blue-300">{ROLE_LABELS[r]}</div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">{ROLE_DESCRIPTIONS[r]}</p>
            </div>
          ))}
        </div>
      </div>

      {isAdmin && (
        <form onSubmit={handleAddUser} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#123B80] dark:text-blue-200">
                Thêm email giáo viên & Cấp quyền truy cập Google
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Nhập chính xác email Gmail của giáo viên. Khi giáo viên đăng nhập Google trên máy tính hoặc điện thoại, hệ thống tự động kích hoạt đúng vai trò và phạm vi lớp được phân công.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="add-user-name" className="block text-xs font-semibold mb-1">Họ và tên *</label>
              <input
                id="add-user-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="VD: Cô Nguyễn Thị Lan"
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label htmlFor="add-user-email" className="block text-xs font-semibold mb-1">Email Google *</label>
              <input
                id="add-user-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="giaovien@gmail.com"
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label htmlFor="add-user-role" className="block text-xs font-semibold mb-1">Vai trò</label>
              <select
                id="add-user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-raised-navy px-4 py-2 rounded-xl text-xs font-bold h-[38px] cursor-pointer">
              + Cấp quyền giáo viên
            </button>
          </div>

          {role === 'gvcn' && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Phân công lớp phụ trách cho GVCN ({selectedClassIds.length} lớp đã chọn):
              </div>
              {yearClasses.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có lớp nào trong năm học hiện tại. Bạn có thể tạo lớp trước rồi quay lại phân công lớp bất kỳ lúc nào.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {yearClasses.map((c) => {
                    const checked = selectedClassIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                          checked
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-[#2563EB] text-[#123B80] dark:text-blue-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFormClass(c.id)}
                          className="accent-[#123B80]"
                        />
                        Lớp {c.name}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </form>
      )}

      {/* Users & Pending Invites Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4 font-bold">Họ và tên / Email Google</th>
                <th className="py-3 px-4 font-bold">Vai trò</th>
                <th className="py-3 px-4 font-bold">Phạm vi lớp phân công</th>
                <th className="py-3 px-4 font-bold">Trạng thái</th>
                {isAdmin && <th className="py-3 px-4 font-bold text-right">Quản lý tài khoản</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {managedRows.map((row) => {
                const isSelf = Boolean(row.uid && row.uid === currentUser?.uid);
                const lockedProtected = row.isOwnerAdmin || isSelf;
                const isEditingClasses = editingClassKey === row.key;

                return (
                  <tr key={row.key} className={!row.active ? 'bg-red-50/40 dark:bg-red-950/15' : undefined}>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {row.displayName}
                        {row.isOwnerAdmin && (
                          <span className="ml-2 text-[10px] font-bold text-[#D71920] uppercase">
                            (Chủ dự án)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {row.email || row.uid || '—'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {isAdmin && !lockedProtected ? (
                        <select
                          aria-label={`Đổi vai trò cho ${row.displayName}`}
                          value={row.role}
                          onChange={(e) => handleChangeRole(row, e.target.value as UserRole)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-[#123B80] dark:text-blue-300"
                        >
                          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-semibold text-[#123B80] dark:text-blue-300">
                          {ROLE_LABELS[row.role]}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {isEditingClasses ? (
                        <div className="space-y-2 max-w-xs">
                          <div className="flex flex-wrap gap-1.5">
                            {yearClasses.map((c) => {
                              const checked = editingClassDraft.includes(c.id);
                              return (
                                <label
                                  key={c.id}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                                    checked
                                      ? 'bg-blue-50 dark:bg-blue-950/60 border-[#2563EB] text-[#123B80] dark:text-blue-200'
                                      : 'border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleEditClass(c.id)}
                                    className="accent-[#123B80]"
                                  />
                                  {c.name}
                                </label>
                              );
                            })}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveClassAssignment(row)}
                              className="px-2.5 py-1 rounded-md bg-[#16A34A] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Lưu lớp
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingClassKey(null)}
                              className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span>
                            {row.assignedClassIds?.length
                              ? row.assignedClassIds
                                  .map((cid) => state.classes.find((c) => c.id === cid)?.name || cid)
                                  .join(', ')
                              : row.role === 'gvcn'
                                ? 'Chưa phân công lớp'
                                : 'Toàn Liên đội (theo vai trò)'}
                          </span>
                          {isAdmin && row.role === 'gvcn' && (
                            <button
                              type="button"
                              onClick={() => handleOpenClassEditor(row)}
                              className="text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                            >
                              Phân công lớp
                            </button>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {row.status === 'active' && (
                        <span className="font-bold text-[#16A34A]">Đang hoạt động</span>
                      )}
                      {row.status === 'pending_invite' && (
                        <span className="font-bold text-[#2563EB]">Chờ đăng nhập Google</span>
                      )}
                      {row.status === 'locked' && (
                        <span className="font-bold text-[#D71920]">Đã tạm khóa</span>
                      )}
                    </td>

                    {isAdmin && (
                      <td className="py-3 px-4 text-right">
                        {!lockedProtected ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(row)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                row.active
                                  ? 'border-amber-300 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                  : 'border-emerald-300 text-[#16A34A] hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                              }`}
                            >
                              {row.active ? (
                                <>
                                  <Lock className="w-3 h-3" />
                                  Khóa
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3 h-3" />
                                  Mở khóa
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                askConfirm({
                                  title: 'Thu hồi quyền tài khoản',
                                  message: `Xóa quyền truy cập của "${row.displayName}" (${row.email || row.uid}) khỏi hệ thống?`,
                                  danger: true,
                                  onConfirm: () =>
                                    revokeAccountAccess({
                                      uid: row.uid,
                                      inviteEmail: row.inviteEmail,
                                      displayName: row.displayName,
                                      email: row.email,
                                    }),
                                })
                              }
                              className="text-xs text-[#D71920] font-semibold hover:underline cursor-pointer"
                            >
                              Thu hồi
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Được bảo vệ</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <h3 className="text-sm font-bold mb-3">Nhật ký thao tác quan trọng (Audit Log – Chỉ ghi thêm)</h3>
        <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
          {state.auditLogs.length === 0 ? (
            <p className="text-slate-500">Chưa có nhật ký thao tác.</p>
          ) : (
            state.auditLogs.slice(0, 30).map((log) => (
              <div key={log.id} className="pb-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[#123B80] dark:text-blue-300">[{log.action}]</span>{' '}
                  <span className="font-semibold">{log.module}:</span> {log.detail}
                </div>
                <div className="text-[11px] text-slate-500 font-mono-num">
                  {log.actorName} · {String(log.createdAt || '').slice(0, 16).replace('T', ' ')}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 6. CÀI ĐẶT NHẬN DIỆN, SAO LƯU / KHÔI PHỤC & HƯỚNG DẪN TRIỂN KHAI ====================
export const SettingsAndBackupView: React.FC = () => {
  const {
    state,
    mode,
    firebaseStatus,
    aiStatus,
    updateSchoolConfig,
    restoreFullState,
    resetDemoData,
    setShowSetupWizard,
    notify,
  } = useApp();

  const [name, setName] = useState(state.school.name);
  const [teamName, setTeamName] = useState(state.school.teamName);
  const [address, setAddress] = useState(state.school.address);
  const [slogan, setSlogan] = useState(state.school.slogan);
  const [tptName, setTptName] = useState(state.school.tptName);
  const [tptPosition, setTptPosition] = useState(state.school.tptPosition || 'Giáo viên – Tổng phụ trách Đội');
  const [tptQualification, setTptQualification] = useState(state.school.tptQualification || '');
  const [tptPhone, setTptPhone] = useState(state.school.tptPhone || '');
  const [tptEmail, setTptEmail] = useState(state.school.tptEmail || '');
  const [tptDuty, setTptDuty] = useState(state.school.tptDuty || '');
  const [principalName, setPrincipalName] = useState(state.school.principalName);
  const [vicePrincipals, setVicePrincipals] = useState(state.school.vicePrincipals || '');
  const [totalStaff, setTotalStaff] = useState(String(state.school.totalStaff ?? 71));
  const [totalCampuses, setTotalCampuses] = useState(String(state.school.totalCampuses ?? 3));
  const [overviewText, setOverviewText] = useState(state.school.overviewText || '');
  const [logoUrl, setLogoUrl] = useState(resolveEmblemUrl(state.school.logoUrl));
  const [bannerUrl, setBannerUrl] = useState(state.school.bannerUrl);
  const [primaryNavy, setPrimaryNavy] = useState(state.school.primaryNavy);
  const [primaryBlue, setPrimaryBlue] = useState(state.school.primaryBlue);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSchoolConfig({
      name: name.trim(),
      teamName: teamName.trim(),
      address: address.trim(),
      slogan: slogan.trim(),
      tptName: tptName.trim(),
      tptPosition: tptPosition.trim(),
      tptQualification: tptQualification.trim(),
      tptPhone: tptPhone.trim(),
      tptEmail: tptEmail.trim(),
      tptDuty: tptDuty.trim(),
      principalName: principalName.trim(),
      vicePrincipals: vicePrincipals.trim(),
      totalStaff: Math.max(0, Number(totalStaff) || 0),
      totalCampuses: Math.max(1, Number(totalCampuses) || 1),
      overviewText: overviewText.trim(),
      logoUrl: logoUrl.trim(),
      bannerUrl: bannerUrl.trim(),
      primaryNavy,
      primaryBlue,
    });
    notify('Đã lưu cài đặt thông tin nhà trường & nhận diện Liên đội thành công!', 'success');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppDatabaseState;
      if (!parsed?.school || !Array.isArray(parsed.classes)) {
        notify('Tệp JSON sao lưu không đúng cấu trúc Sổ Liên Đội 4.0.', 'error');
        return;
      }
      await restoreFullState(parsed);
    } catch {
      notify('Không thể đọc tệp sao lưu JSON.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Thông tin Nhà trường, Tổng phụ trách Đội & Nhận diện</h2>
          <button type="button" onClick={() => setShowSetupWizard(true)} className="text-xs font-semibold text-[#2563EB] hover:underline">
            Mở lại Trình hướng dẫn 9 bước
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Tên trường</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tên Liên đội</label>
            <input value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Địa chỉ</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Khẩu hiệu / Thông điệp</label>
            <input value={slogan} onChange={(e) => setSlogan(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Hiệu trưởng nhà trường</label>
            <input value={principalName} onChange={(e) => setPrincipalName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Phó Hiệu trưởng</label>
            <input value={vicePrincipals} onChange={(e) => setVicePrincipals(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tổng số cán bộ, giáo viên, nhân viên</label>
            <input type="number" min={0} value={totalStaff} onChange={(e) => setTotalStaff(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Số điểm trường</label>
            <input type="number" min={1} value={totalCampuses} onChange={(e) => setTotalCampuses(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Họ và tên Tổng phụ trách Đội</label>
            <input value={tptName} onChange={(e) => setTptName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Chức vụ Tổng phụ trách Đội</label>
            <input value={tptPosition} onChange={(e) => setTptPosition(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Trình độ chuyên môn TPT Đội</label>
            <input value={tptQualification} onChange={(e) => setTptQualification(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Số điện thoại TPT</label>
              <input value={tptPhone} onChange={(e) => setTptPhone(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email TPT</label>
              <input value={tptEmail} onChange={(e) => setTptEmail(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Nhiệm vụ Tổng phụ trách Đội</label>
            <input value={tptDuty} onChange={(e) => setTptDuty(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Khái quát tình hình tổ chức và hoạt động Liên đội</label>
            <textarea rows={5} value={overviewText} onChange={(e) => setOverviewText(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">URL Huy hiệu Đội / Logo</label>
            <input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">URL Ảnh Banner hoạt động</label>
            <input value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Màu xanh dương đậm Banner</label>
            <input type="color" value={primaryNavy} onChange={(e) => setPrimaryNavy(e.target.value)} className="h-9 w-20 rounded-lg border border-slate-300" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Màu xanh dương công nghệ</label>
            <input type="color" value={primaryBlue} onChange={(e) => setPrimaryBlue(e.target.value)} className="h-9 w-20 rounded-lg border border-slate-300" />
          </div>
        </div>

        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold cursor-pointer">
          Lưu thông tin đơn vị & nhận diện
        </button>
      </form>

      {/* Backup & Restore */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-bold">Sao lưu & Khôi phục dữ liệu hệ thống</h3>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              exportJsonBackup(
                state,
                `Sao_Luu_So_Lien_Doi_4.0_${new Date().toISOString().slice(0, 10)}.json`
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Tải bản sao lưu toàn bộ (.json)
          </button>

          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
            <Upload className="w-4 h-4" />
            Khôi phục từ tệp sao lưu (.json)
            <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
          </label>

          {mode === 'demo' && (
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 text-[#D71920] text-xs font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              Đặt lại dữ liệu DEMO gốc
            </button>
          )}
        </div>
      </div>

      {/* Infrastructure & Deployment Guide */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Trạng thái hạ tầng &amp; Gói triển khai độc lập (Netlify / Cloud Run)
        </h3>
        <div>• Chế độ hiện tại: <strong>{mode === 'firebase' ? 'Trực tuyến – Cloud Firestore' : 'DEMO cục bộ trên trình duyệt'}</strong></div>
        <div>• Dự án Firebase: <span className="font-mono">{FIREBASE_PROJECT_ID || 'Chưa cấu hình'}</span> · Database ID: <span className="font-mono">{FIRESTORE_DATABASE_ID || '—'}</span></div>
        <div>• Kết nối Firestore: {firebaseStatus.message}</div>
        <div>• Dịch vụ Gemini AI (Server-side): {aiStatus.message}</div>
        <div className="pt-2 flex flex-wrap gap-2">
          <a
            href="/api/export/so-lien-doi-4.0-netlify-source.zip"
            download="so-lien-doi-4.0-netlify-source.zip"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Tải bộ mã nguồn đầy đủ Netlify (.zip – GitHub / Functions)
          </a>
          <a
            href="/api/export/so-lien-doi-4.0-netlify-dist.zip"
            download="so-lien-doi-4.0-netlify-dist.zip"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 text-[#16A34A]" />
            Tải thư mục dist/ sẵn sàng kéo thả Netlify Drop (.zip)
          </a>
        </div>
        <div className="pt-2 text-[11px] text-slate-500">
          Khuyến nghị bảo mật: Trước khi chia sẻ rộng rãi toàn trường, Quản trị viên nên rà soát lại tệp <code>firestore.rules</code>, thêm tên miền Netlify vào Firebase Authorized Domains, cấp tài khoản đúng vai trò cho từng giáo viên chủ nhiệm và định kỳ xuất bản sao lưu cuối mỗi học kỳ.
        </div>
      </div>
    </div>
  );
};
