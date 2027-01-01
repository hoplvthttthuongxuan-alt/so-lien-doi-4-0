import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Database,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp, makeId } from '../context/AppContext';
import { APP_ASSETS, resolveEmblemUrl } from '../config/assets';
import { ROLE_LABELS, UserRole } from '../types/domain';

export const WelcomeScreen: React.FC = () => {
  const { loginWithGoogle, enterDemoMode, authError, clearAuthError, loadingData } = useApp();
  const [demoRole, setDemoRole] = useState<UserRole>('admin');

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-slate-950 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-5xl w-full mx-auto my-auto">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="h-1.5 w-full pioneer-ribbon-bar" aria-hidden="true" />
          <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left institutional identity hero */}
          <div className="lg:col-span-6 bg-gradient-to-br from-[#0F2F70] via-[#1748A6] to-[#2563EB] text-white p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-20 h-20 rounded-full bg-white p-1.5 border-[3px] border-[#FFD54F] shadow-lg shrink-0 flex items-center justify-center">
                  <img
                    src={APP_ASSETS.emblem}
                    alt="Huy hiệu Đội TNTP Hồ Chí Minh"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-xs font-extrabold tracking-wider text-[#FFD54F]">
                    ĐỘI TNTP HỒ CHÍ MINH
                  </p>
                  <h2 className="text-base font-extrabold leading-snug text-white">
                    LIÊN ĐỘI TRƯỜNG TIỂU HỌC THƯỜNG XUÂN
                  </h2>
                  <p className="text-xs text-blue-100 mt-0.5">Xã Thường Xuân, tỉnh Thanh Hóa</p>
                </div>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance mb-3 text-white drop-shadow-xs">
                SỔ LIÊN ĐỘI <span className="text-[#FFD54F]">4.0</span>
              </h1>
              <p className="text-sm sm:text-base text-blue-50/95 leading-relaxed mb-5">
                Không gian quản lý và kết nối công tác Đội số. Số hóa toàn diện hồ sơ chi đội,
                nhi đồng, chấm điểm thi đua, trình chiếu chào cờ và báo cáo tự động.
              </p>

              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[#FFE066] to-[#F5B700] text-[#123B80] font-extrabold text-xs px-3.5 py-1.5 rounded-lg shadow-sm mb-4">
                NĂM HỌC 2026 – 2027
              </div>

              <p className="text-sm font-medium text-white/95 italic">
                “Kết nối – Chuyển đổi số – Sáng tạo – Tiến bước.”
              </p>
            </div>

            <div className="relative z-10 mt-6 pt-5 border-t border-white/15">
              <div className="rounded-xl overflow-hidden border border-white/20 h-36 bg-[#0d2c63]">
                <img
                  src={APP_ASSETS.bannerPhoto}
                  alt="Học sinh đeo khăn quàng đỏ tại sân trường"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-bottom"
                />
              </div>
            </div>
          </div>

          {/* Right auth & mode selection */}
          <div className="lg:col-span-6 p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-extrabold section-title-accent mb-1.5">
                Chọn chế độ làm việc
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                Hệ thống phân tách hoàn toàn giữa <strong>Cơ sở dữ liệu chính thức</strong> (lưu trực tuyến trên Firebase Cloud) và <strong>Chế độ DEMO</strong> (dữ liệu minh họa cục bộ).
              </p>

              {/* Official Cloud Login */}
              <div className="p-4 rounded-2xl border border-red-100 dark:border-red-900/40 bg-gradient-to-br from-red-50/60 to-white dark:from-slate-800/60 dark:to-slate-900 mb-4 shadow-xs">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#123B80] dark:text-blue-200 flex items-center gap-2">
                      <Cloud className="w-4 h-4 text-[#2563EB]" />
                      Dữ liệu chính thức (Firebase Cloud)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      Đăng nhập bằng tài khoản Google đã được phân quyền để đồng bộ dữ liệu thực tế qua các năm học.
                    </p>
                  </div>
                </div>
                {authError && (
                  <div
                    role="alert"
                    className="mb-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-[#D71920] mt-0.5" />
                      <span className="leading-relaxed">{authError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={clearAuthError}
                      aria-label="Đóng thông báo lỗi"
                      className="text-red-500 hover:text-red-700 shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  disabled={loadingData}
                  onClick={loginWithGoogle}
                  className="btn-raised-red w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {loadingData ? 'Đang xác thực tài khoản Google...' : 'Đăng nhập với Google (Chính thức)'}
                </button>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  Quyền truy cập được xác thực tự động theo email Google do Quản trị viên cấp. Không cho phép tự chọn vai trò trong chế độ chính thức.
                </p>
              </div>

              {/* Demo Mode */}
              <div className="p-4 rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-gradient-to-br from-blue-50/60 to-white dark:from-slate-800/60 dark:to-slate-900 shadow-xs">
                <h3 className="text-sm font-extrabold text-[#123B80] dark:text-blue-200 flex items-center gap-2 mb-1">
                  <PlayCircle className="w-4 h-4 text-[#16A34A]" />
                  Trải nghiệm Chế độ DEMO (Dữ liệu minh họa)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                  Dùng thử toàn bộ 29 phân hệ, biểu đồ, chấm điểm, xuất báo cáo và trình chiếu chào cờ với bộ dữ liệu minh họa tách biệt (chỉ lưu cục bộ trên trình duyệt).
                </p>

                <div className="mb-3.5">
                  <label
                    htmlFor="demo-role-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Chọn vai trò trải nghiệm phân quyền:
                  </label>
                  <select
                    id="demo-role-select"
                    value={demoRole}
                    onChange={(e) => setDemoRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
                  >
                    {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => enterDemoMode(demoRole)}
                  className="btn-raised-navy w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold cursor-pointer"
                >
                  Vào Dashboard chế độ DEMO
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Institutional security & separation note */}
            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Database className="w-3.5 h-3.5 shrink-0 text-[#16A34A]" />
                <span>Lưu trữ trực tuyến an toàn theo từng năm học, phân quyền rõ ràng 6 vai trò.</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#2563EB]" />
                <span>Tích hợp Trợ lý AI soạn thảo kế hoạch, kịch bản chào cờ và báo cáo tự động.</span>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
        Sổ Liên Đội 4.0 · Liên đội Trường Tiểu học Thường Xuân, xã Thường Xuân, tỉnh Thanh Hóa
      </footer>
    </div>
  );
};

const WIZARD_STEPS = [
  '1. Thông tin nhà trường',
  '2. Logo & Ảnh banner',
  '3. Tổng phụ trách Đội',
  '4. Thiết lập năm học',
  '5. Khai báo lớp học',
  '6. Nhập học sinh mẫu đầu tiên',
  '7. Phân loại Đội viên / Nhi đồng',
  '8. Tiêu chí thi đua',
  '9. Tài khoản & Phân quyền',
];

export const SetupWizardModal: React.FC = () => {
  const {
    showSetupWizard,
    setShowSetupWizard,
    state,
    activeSchoolYearId,
    updateSchoolConfig,
    upsertClass,
    upsertStudent,
    notify,
  } = useApp();

  const [step, setStep] = useState(0);
  const [schoolName, setSchoolName] = useState(state.school.name);
  const [teamName, setTeamName] = useState(state.school.teamName);
  const [address, setAddress] = useState(state.school.address);
  const [slogan, setSlogan] = useState(state.school.slogan);
  const [logoUrl, setLogoUrl] = useState(resolveEmblemUrl(state.school.logoUrl));
  const [bannerUrl, setBannerUrl] = useState(state.school.bannerUrl);
  const [tptName, setTptName] = useState(state.school.tptName);
  const [principalName, setPrincipalName] = useState(state.school.principalName);

  // Quick class form in step 5
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [newClassGvcn, setNewClassGvcn] = useState('');

  // Quick student form in step 6
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentStatus, setNewStudentStatus] = useState<'doi_vien' | 'nhi_dong' | 'chua_xac_dinh'>('doi_vien');

  if (!showSetupWizard) return null;

  const yearClasses = state.classes.filter((c) => c.schoolYearId === activeSchoolYearId);

  const handleQuickAddClass = async () => {
    if (!newClassName.trim() || !newClassGvcn.trim()) {
      notify('Vui lòng nhập Tên lớp và Giáo viên chủ nhiệm.', 'error');
      return;
    }
    await upsertClass({
      id: makeId('cls'),
      code: newClassName.trim().toUpperCase(),
      name: newClassName.trim().toUpperCase(),
      grade: newClassGrade,
      homeroomTeacher: newClassGvcn.trim(),
      campusId: state.campuses[0]?.id || '',
      campusName: state.campuses[0]?.name || 'Điểm trường chính',
      schoolYearId: activeSchoolYearId,
      branchName: newClassGrade >= 3 ? `Chi đội ${newClassName.trim().toUpperCase()}` : `Lớp Nhi đồng ${newClassName.trim().toUpperCase()}`,
      isTeamBranch: newClassGrade >= 3,
    });
    setNewClassName('');
    setNewClassGvcn('');
    notify('Đã thêm lớp học mới vào cơ sở dữ liệu.', 'success');
  };

  const handleQuickAddStudent = async () => {
    if (!newStudentName.trim() || yearClasses.length === 0) {
      notify('Cần ít nhất 1 lớp học và nhập họ tên học sinh.', 'error');
      return;
    }
    const targetCls = yearClasses[0];
    await upsertStudent({
      id: makeId('st'),
      studentCode: `TX-${Date.now().toString().slice(-4)}`,
      fullName: newStudentName.trim(),
      birthDate: '',
      gender: 'Nữ',
      classId: targetCls.id,
      className: targetCls.name,
      grade: targetCls.grade,
      ethnicity: 'Kinh',
      memberStatus: newStudentStatus,
      admissionStatus: newStudentStatus === 'doi_vien' ? 'admitted' : 'none',
      admissionDate: '',
      teamRole: newStudentStatus === 'doi_vien' ? 'Đội viên' : 'Nhi đồng',
      starGroupName: '',
      trainingResult: '',
      achievements: '',
      notes: '',
      schoolYearId: activeSchoolYearId,
    });
    setNewStudentName('');
    notify(`Đã thêm hồ sơ học sinh vào lớp ${targetCls.name}.`, 'success');
  };

  const handleFinish = async () => {
    await updateSchoolConfig({
      name: schoolName.trim() || state.school.name,
      teamName: teamName.trim() || state.school.teamName,
      address: address.trim() || state.school.address,
      slogan: slogan.trim() || state.school.slogan,
      logoUrl: logoUrl.trim() || state.school.logoUrl,
      bannerUrl: bannerUrl.trim() || state.school.bannerUrl,
      tptName: tptName.trim(),
      principalName: principalName.trim(),
      setupCompleted: true,
    });
    setShowSetupWizard(false);
    notify('Hoàn tất thiết lập ban đầu cho Sổ Liên Đội 4.0!', 'success');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Trình hướng dẫn cài đặt ban đầu (9 bước)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bước {step + 1} / {WIZARD_STEPS.length}: {WIZARD_STEPS[step]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSetupWizard(false)}
            aria-label="Đóng trình hướng dẫn"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step progress bar */}
        <div className="px-6 pt-3 pb-2 flex gap-1.5">
          {WIZARD_STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              title={label}
              className={`h-2 flex-1 rounded-full transition-colors ${
                idx <= step ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {step === 0 && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tên trường</label>
                <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tên Liên đội</label>
                <input value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Địa chỉ</label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Thông điệp / Khẩu hiệu</label>
                <input value={slogan} onChange={(e) => setSlogan(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Đường dẫn Huy hiệu Đội / Logo nhà trường</label>
                <input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Đường dẫn Ảnh hoạt động Banner</label>
                <input value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <p className="text-xs text-slate-500">
                Quản trị viên có thể thay đổi trực tiếp logo và hình ảnh banner bất kỳ lúc nào trong mục Cài đặt.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Họ và tên Tổng phụ trách Đội</label>
                <input value={tptName} onChange={(e) => setTptName(e.target.value)} placeholder="Nhập họ và tên Tổng phụ trách Đội" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Họ và tên Hiệu trưởng</label>
                <input value={principalName} onChange={(e) => setPrincipalName(e.target.value)} placeholder="Nhập họ và tên Hiệu trưởng" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-2">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Năm học mặc định hiện hành: <strong>{state.school.currentSchoolYear}</strong>.
              </p>
              <p className="text-xs text-slate-500">
                Bạn có thể khởi tạo thêm các năm học 2027 – 2028 và thực hiện chuyển lớp hàng loạt trong phân hệ Quản lý năm học.
              </p>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Hiện có <strong>{yearClasses.length}</strong> lớp trong năm học hiện tại. Khai báo nhanh một lớp hoặc nhập hàng loạt từ Excel sau khi hoàn tất.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input value={newClassName} onChange={(e) => setNewClassName(e.target.value)} placeholder="Tên lớp (VD: 3A)" className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <select value={newClassGrade} onChange={(e) => setNewClassGrade(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  {[1, 2, 3, 4, 5].map((g) => (
                    <option key={g} value={g}>Khối {g}</option>
                  ))}
                </select>
                <input value={newClassGvcn} onChange={(e) => setNewClassGvcn(e.target.value)} placeholder="Giáo viên chủ nhiệm" className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
              </div>
              <button type="button" onClick={handleQuickAddClass} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold">
                + Thêm lớp ngay
              </button>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Thêm nhanh một học sinh để kiểm tra danh sách hoặc sử dụng công cụ Nhập từ Excel (.xlsx/.csv) ở thanh công cụ.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input value={newStudentName} onChange={(e) => setNewStudentName(e.target.value)} placeholder="Họ và tên học sinh" className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                <select value={newStudentStatus} onChange={(e) => setNewStudentStatus(e.target.value as 'doi_vien' | 'nhi_dong' | 'chua_xac_dinh')} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <option value="doi_vien">Đội viên</option>
                  <option value="nhi_dong">Nhi đồng</option>
                  <option value="chua_xac_dinh">Chưa xác định</option>
                </select>
              </div>
              <button type="button" onClick={handleQuickAddStudent} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold">
                + Thêm học sinh
              </button>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Hệ thống tuyệt đối <strong>không tự động gán học sinh là đội viên chỉ dựa vào khối lớp</strong>.
              </p>
              <p className="text-xs text-slate-500">
                Tổng phụ trách và GVCN xác nhận từng học sinh thuộc trạng thái Đội viên, Nhi đồng hoặc Chưa xác định tại phân hệ Quản lý học sinh & Kết nạp đội viên.
              </p>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Đã nạp sẵn <strong>{state.competitionCriteria.length} tiêu chí thi đua chuẩn</strong> (Đi học đúng giờ, Chuyên cần, Đồng phục, Khăn quàng đỏ, Vệ sinh, Xếp hàng, Thể dục giữa giờ, Sinh hoạt Đội/Sao, Việc tốt...).
              </p>
              <p className="text-xs text-slate-500">
                Bạn có thể điều chỉnh điểm tối đa, điểm cộng và điểm trừ tại phân hệ Chấm điểm thi đua.
              </p>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2 text-[#16A34A] font-semibold">
                <UserCheck className="w-4 h-4" />
                Sẵn sàng phân quyền 6 vai trò chuẩn (Quản trị viên, BGH, TPT, GVCN, BCH, Sao đỏ)
              </div>
              <p className="text-xs text-slate-500">
                Mọi thao tác quan trọng đều được ghi nhận trong Nhật ký hệ thống và bảo vệ bởi quy tắc Firestore Security Rules.
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 disabled:opacity-40"
          >
            Quay lại
          </button>
          {step < WIZARD_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="px-5 py-2 rounded-xl bg-[#123B80] hover:bg-[#0e2e66] text-white text-sm font-semibold"
            >
              Tiếp theo
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-sm font-semibold"
            >
              <CheckCircle2 className="w-4 h-4" />
              Hoàn tất thiết lập
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
