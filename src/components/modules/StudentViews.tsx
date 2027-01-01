import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Lock,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { makeId, useApp } from '../../context/AppContext';
import { AdmissionStatus, MemberStatus, Student } from '../../types/domain';
import { hasPermission } from '../../utils/analytics';
import { exportToExcel } from '../../utils/exportUtils';

const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  doi_vien: 'Đội viên',
  nhi_dong: 'Nhi đồng',
  chua_xac_dinh: 'Chưa xác định',
};

const ADMISSION_LABEL: Record<AdmissionStatus, string> = {
  none: 'Chưa lập kế hoạch',
  planned: 'Dự kiến kết nạp',
  eligible: 'Đủ điều kiện',
  admitted: 'Đã kết nạp Đội',
};

export const StudentManagementView: React.FC<{
  filterPreset?: 'all' | 'doi_vien' | 'nhi_dong' | 'admissions';
}> = ({ filterPreset = 'all' }) => {
  const {
    state,
    activeSchoolYearId,
    currentUser,
    upsertStudent,
    deleteStudent,
    askConfirm,
    notify,
    setActiveRoute,
  } = useApp();

  const role = currentUser?.role || 'sao_do';
  const canView = hasPermission(role, 'view_students');

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | MemberStatus>(
    filterPreset === 'doi_vien' ? 'doi_vien' : filterPreset === 'nhi_dong' ? 'nhi_dong' : 'all'
  );
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [studentCode, setStudentCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'Nam' | 'Nữ'>('Nữ');
  const [classId, setClassId] = useState('');
  const [ethnicity, setEthnicity] = useState('Kinh');
  const [memberStatus, setMemberStatus] = useState<MemberStatus>('chua_xac_dinh');
  const [admissionStatus, setAdmissionStatus] = useState<AdmissionStatus>('none');
  const [admissionDate, setAdmissionDate] = useState('');
  const [teamRole, setTeamRole] = useState('');
  const [starGroupName, setStarGroupName] = useState('');
  const [trainingResult, setTrainingResult] = useState('');
  const [achievements, setAchievements] = useState('');
  const [notes, setNotes] = useState('');

  const yearClasses = useMemo(() => {
    const all = state.classes.filter((c) => c.schoolYearId === activeSchoolYearId);
    if (role === 'gvcn' && currentUser?.assignedClassIds?.length) {
      return all.filter((c) => currentUser.assignedClassIds.includes(c.id));
    }
    return all;
  }, [state.classes, activeSchoolYearId, role, currentUser]);

  const filteredStudents = useMemo(() => {
    return state.students
      .filter((s) => {
        if (s.schoolYearId !== activeSchoolYearId || s.archived) return false;
        if (role === 'gvcn' && currentUser?.assignedClassIds?.length) {
          if (!currentUser.assignedClassIds.includes(s.classId)) return false;
        }
        if (filterPreset === 'doi_vien' && s.memberStatus !== 'doi_vien') return false;
        if (filterPreset === 'nhi_dong' && s.memberStatus !== 'nhi_dong') return false;
        if (filterPreset === 'admissions') {
          if (s.admissionStatus === 'none' && s.grade < 3) return false;
        }
        if (statusFilter !== 'all' && s.memberStatus !== statusFilter) return false;
        if (gradeFilter !== 'all' && s.grade !== gradeFilter) return false;
        if (classFilter !== 'all' && s.classId !== classFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            s.fullName.toLowerCase().includes(q) ||
            s.studentCode.toLowerCase().includes(q) ||
            s.className.toLowerCase().includes(q) ||
            s.starGroupName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.grade - b.grade || a.className.localeCompare(b.className, 'vi') || a.fullName.localeCompare(b.fullName, 'vi'));
  }, [state.students, activeSchoolYearId, role, currentUser, filterPreset, statusFilter, gradeFilter, classFilter, search]);

  if (!canView) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-xl mx-auto">
        <Lock className="w-8 h-8 text-[#D71920] mx-auto mb-3" />
        <h2 className="text-base font-bold mb-1">Hạn chế truy cập dữ liệu cá nhân học sinh</h2>
        <p className="text-xs text-slate-500">
          Theo chính sách bảo vệ dữ liệu trẻ em, vai trò hiện tại không có quyền xem danh sách hồ sơ chi tiết học sinh.
        </p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const pagedStudents = filteredStudents.slice((page - 1) * pageSize, page * pageSize);

  const openNew = () => {
    const firstCls = yearClasses[0];
    setEditing(null);
    setStudentCode(`TX-${Date.now().toString().slice(-5)}`);
    setFullName('');
    setBirthDate('');
    setGender('Nữ');
    setClassId(firstCls?.id || '');
    setEthnicity('Kinh');
    setMemberStatus(filterPreset === 'doi_vien' ? 'doi_vien' : filterPreset === 'nhi_dong' ? 'nhi_dong' : 'chua_xac_dinh');
    setAdmissionStatus(filterPreset === 'admissions' ? 'planned' : filterPreset === 'doi_vien' ? 'admitted' : 'none');
    setAdmissionDate('');
    setTeamRole('');
    setStarGroupName('');
    setTrainingResult('');
    setAchievements('');
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setStudentCode(s.studentCode);
    setFullName(s.fullName);
    setBirthDate(s.birthDate);
    setGender(s.gender);
    setClassId(s.classId);
    setEthnicity(s.ethnicity);
    setMemberStatus(s.memberStatus);
    setAdmissionStatus(s.admissionStatus);
    setAdmissionDate(s.admissionDate);
    setTeamRole(s.teamRole);
    setStarGroupName(s.starGroupName);
    setTrainingResult(s.trainingResult);
    setAchievements(s.achievements);
    setNotes(s.notes);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = yearClasses.find((c) => c.id === classId);
    if (!fullName.trim() || !studentCode.trim() || !targetCls) {
      notify('Vui lòng nhập đầy đủ Mã học sinh, Họ tên và Lớp học.', 'error');
      return;
    }
    if (!hasPermission(role, 'manage_students', { classId: targetCls.id, assignedClassIds: currentUser?.assignedClassIds })) {
      notify('Bạn chỉ có quyền cập nhật học sinh thuộc lớp được phân công.', 'error');
      return;
    }
    await upsertStudent({
      id: editing?.id || makeId('st'),
      studentCode: studentCode.trim().toUpperCase(),
      fullName: fullName.trim(),
      birthDate,
      gender,
      classId: targetCls.id,
      className: targetCls.name,
      grade: targetCls.grade,
      ethnicity: ethnicity.trim() || 'Kinh',
      memberStatus,
      admissionStatus,
      admissionDate,
      teamRole: teamRole.trim(),
      starGroupName: starGroupName.trim(),
      trainingResult: trainingResult.trim(),
      achievements: achievements.trim(),
      notes: notes.trim(),
      schoolYearId: activeSchoolYearId,
      archived: false,
    });
    setShowForm(false);
    notify(editing ? 'Đã cập nhật hồ sơ học sinh.' : 'Đã thêm hồ sơ học sinh mới.', 'success');
  };

  const handleAdvanceAdmission = async (st: Student, nextStatus: AdmissionStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    await upsertStudent({
      ...st,
      admissionStatus: nextStatus,
      memberStatus: nextStatus === 'admitted' ? 'doi_vien' : st.memberStatus,
      admissionDate: nextStatus === 'admitted' ? st.admissionDate || today : st.admissionDate,
      teamRole: nextStatus === 'admitted' && !st.teamRole ? 'Đội viên' : st.teamRole,
    });
    notify(
      nextStatus === 'admitted'
        ? `Đã xác nhận kết nạp Đội viên cho em ${st.fullName}!`
        : `Đã cập nhật trạng thái chuẩn bị kết nạp cho em ${st.fullName}.`,
      'success'
    );
  };

  const handleExport = () => {
    exportToExcel(
      filteredStudents.map((s) => ({
        'Mã HS': s.studentCode,
        'Họ và tên': s.fullName,
        'Ngày sinh': s.birthDate,
        'Giới tính': s.gender,
        'Lớp': s.className,
        'Khối': s.grade,
        'Dân tộc': s.ethnicity,
        'Trạng thái': MEMBER_STATUS_LABEL[s.memberStatus],
        'Kết nạp Đội': ADMISSION_LABEL[s.admissionStatus],
        'Ngày kết nạp': s.admissionDate,
        'Chức vụ / Sao': s.teamRole || s.starGroupName,
        'Rèn luyện': s.trainingResult,
      })),
      'DanhSachHocSinh',
      `Danh_Sach_${filterPreset}_TH_Thuong_Xuan.xlsx`
    );
  };

  const headingMap = {
    all: 'Quản lý Hồ sơ điện tử Học sinh',
    doi_vien: 'Quản lý Đội viên TNTP Hồ Chí Minh',
    nhi_dong: 'Quản lý Nhi đồng theo lớp',
    admissions: 'Quy trình Kết nạp Đội viên mới',
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{headingMap[filterPreset]}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Hiển thị <strong className="font-mono-num">{filteredStudents.length}</strong> hồ sơ · Hạn chế thu thập dữ liệu nhạy cảm, tuân thủ bảo vệ quyền riêng tư trẻ em.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveRoute('excel-tools')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" />
            Nhập Excel
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Xuất Excel
          </button>
          {hasPermission(role, 'manage_students') && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Thêm học sinh
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo mã HS, họ tên, lớp, tên Sao..."
            aria-label="Tìm kiếm học sinh"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />
        </div>
        <select
          aria-label="Lọc khối"
          value={gradeFilter}
          onChange={(e) => {
            setGradeFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="all">Tất cả khối</option>
          {[1, 2, 3, 4, 5].map((g) => (
            <option key={g} value={g}>Khối {g}</option>
          ))}
        </select>
        <select
          aria-label="Lọc lớp"
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          <option value="all">Tất cả lớp</option>
          {yearClasses.map((c) => (
            <option key={c.id} value={c.id}>Lớp {c.name}</option>
          ))}
        </select>
        {filterPreset === 'all' && (
          <select
            aria-label="Lọc trạng thái Đội"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | MemberStatus);
              setPage(1);
            }}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="doi_vien">Đội viên</option>
            <option value="nhi_dong">Nhi đồng</option>
            <option value="chua_xac_dinh">Chưa xác định</option>
          </select>
        )}
      </div>

      {/* Add/Edit Student Form */}
      {showForm && (
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold">{editing ? `Cập nhật hồ sơ ${editing.fullName}` : 'Thêm hồ sơ học sinh mới'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Mã định danh nội bộ *</label>
              <input value={studentCode} onChange={(e) => setStudentCode(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Họ và tên *</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Lớp *</label>
              <select value={classId} onChange={(e) => setClassId(e.target.value)} required className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="">-- Chọn lớp --</option>
                {yearClasses.map((c) => (
                  <option key={c.id} value={c.id}>Lớp {c.name} (Khối {c.grade})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ngày sinh</label>
              <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Giới tính</label>
              <select value={gender} onChange={(e) => setGender(e.target.value as 'Nam' | 'Nữ')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="Nữ">Nữ</option>
                <option value="Nam">Nam</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Dân tộc</label>
              <input value={ethnicity} onChange={(e) => setEthnicity(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Trạng thái Đội / Nhi đồng *</label>
              <select value={memberStatus} onChange={(e) => setMemberStatus(e.target.value as MemberStatus)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="doi_vien">Đội viên</option>
                <option value="nhi_dong">Nhi đồng</option>
                <option value="chua_xac_dinh">Chưa xác định</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tiến độ kết nạp Đội</label>
              <select value={admissionStatus} onChange={(e) => setAdmissionStatus(e.target.value as AdmissionStatus)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="none">Chưa lập kế hoạch</option>
                <option value="planned">Dự kiến kết nạp</option>
                <option value="eligible">Đủ điều kiện</option>
                <option value="admitted">Đã kết nạp Đội</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ngày kết nạp Đội</label>
              <input type="date" value={admissionDate} onChange={(e) => setAdmissionDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Chức vụ Đội / Chi đội</label>
              <input value={teamRole} onChange={(e) => setTeamRole(e.target.value)} placeholder="VD: Chi đội trưởng, Đội viên" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Sao nhi đồng (nếu là nhi đồng)</label>
              <input value={starGroupName} onChange={(e) => setStarGroupName(e.target.value)} placeholder="VD: Sao Chăm Ngoan" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kết quả rèn luyện</label>
              <input value={trainingResult} onChange={(e) => setTrainingResult(e.target.value)} placeholder="VD: Hoàn thành tốt" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Thành tích & Quá trình tham gia phong trào</label>
              <input value={achievements} onChange={(e) => setAchievements(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ghi chú</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700">Hủy</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#123B80] text-white text-xs font-semibold">Lưu hồ sơ</button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 font-bold">Mã HS</th>
                <th className="py-3 px-4 font-bold">Họ và tên</th>
                <th className="py-3 px-4 font-bold">Lớp</th>
                <th className="py-3 px-4 font-bold">Giới tính / NS</th>
                <th className="py-3 px-4 font-bold">Trạng thái</th>
                <th className="py-3 px-4 font-bold">
                  {filterPreset === 'admissions' ? 'Tiến độ kết nạp' : 'Chức vụ / Sao / Rèn luyện'}
                </th>
                <th className="py-3 px-4 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pagedStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Không tìm thấy hồ sơ học sinh phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                pagedStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono-num text-slate-500">{s.studentCode}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{s.fullName}</td>
                    <td className="py-3 px-4 font-semibold">{s.className}</td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums">
                      {s.gender} {s.birthDate ? `· ${s.birthDate}` : ''}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      <span
                        className={
                          s.memberStatus === 'doi_vien'
                            ? 'text-[#D71920]'
                            : s.memberStatus === 'nhi_dong'
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }
                      >
                        {MEMBER_STATUS_LABEL[s.memberStatus]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {filterPreset === 'admissions' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{ADMISSION_LABEL[s.admissionStatus]}</span>
                          {s.admissionDate && <span className="text-slate-400">({s.admissionDate})</span>}
                        </div>
                      ) : (
                        <span>
                          {[s.teamRole, s.starGroupName, s.trainingResult].filter(Boolean).join(' · ') || '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {filterPreset === 'admissions' && s.memberStatus !== 'doi_vien' && hasPermission(role, 'manage_students') && (
                          <>
                            {s.admissionStatus !== 'eligible' && (
                              <button
                                type="button"
                                onClick={() => handleAdvanceAdmission(s, 'eligible')}
                                title="Xác nhận đủ điều kiện"
                                className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-[#2563EB] font-semibold text-[11px]"
                              >
                                <UserCheck className="w-3.5 h-3.5 inline mr-1" />
                                Đủ ĐK
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleAdvanceAdmission(s, 'admitted')}
                              title="Kết nạp Đội viên chính thức"
                              className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-[#16A34A] font-semibold text-[11px]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                              Kết nạp
                            </button>
                          </>
                        )}
                        {hasPermission(role, 'manage_students', { classId: s.classId, assignedClassIds: currentUser?.assignedClassIds }) && (
                          <button type="button" onClick={() => openEdit(s)} aria-label={`Sửa hồ sơ ${s.fullName}`} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {['admin', 'tpt'].includes(role) && (
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm({
                                title: 'Xóa hồ sơ học sinh',
                                message: `Xác nhận xóa hồ sơ ${s.fullName} (${s.studentCode})?`,
                                danger: true,
                                onConfirm: () => deleteStudent(s.id),
                              })
                            }
                            aria-label={`Xóa hồ sơ ${s.fullName}`}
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

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>
            Trang <strong className="font-mono-num">{page}</strong> / <strong className="font-mono-num">{totalPages}</strong> (Tổng {filteredStudents.length} hồ sơ)
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
