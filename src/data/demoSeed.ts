import { APP_ASSETS } from '../config/assets';
import { AppDatabaseState, CompetitionCriterion, SchoolConfig } from '../types/domain';

export const DEFAULT_SCHOOL_CONFIG: SchoolConfig = {
  id: 'main',
  name: 'Trường Tiểu học Thường Xuân',
  teamName: 'Liên đội Trường Tiểu học Thường Xuân',
  address: 'Xã Thường Xuân, tỉnh Thanh Hóa',
  educationLevel: 'Tiểu học',
  slogan: 'Kết nối – Chuyển đổi số – Sáng tạo – Tiến bước.',
  tptName: 'Lê Minh Huy',
  tptPosition: 'Giáo viên – Tổng phụ trách Đội',
  tptQualification: 'Đại học sư phạm Âm nhạc',
  tptPhone: '0373922456',
  tptEmail: 'Leminhhuy242@gmail.com',
  tptDuty:
    'Tham mưu, xây dựng kế hoạch, tổ chức và triển khai công tác Đội và phong trào thiếu nhi trong nhà trường.',
  principalName: 'Nguyễn Thị Hà',
  vicePrincipals: 'Lê Văn Hải, Trịnh Thị Yến',
  totalStaff: 71,
  totalCampuses: 3,
  branchSupervisorsNote: 'Các giáo viên chủ nhiệm khối 4, 5',
  pioneerSupervisorsNote: 'Các giáo viên chủ nhiệm khối 1, 2, 3',
  officialSummary: {
    totalStudents: 1071,
    totalClasses: 39,
    totalBranches: 16,
    totalYoungPioneerClasses: 23,
    totalTeamMembers: 376,
    totalYoungPioneers: 695,
    totalExecutiveBoard: 11,
    totalBranchExecutiveBoard: 11,
    totalStarSupervisors: 46,
    gradeBreakdown: [
      { grade: 1, classes: 7, branches: 0, teamMembers: 0, youngPioneers: 188 },
      { grade: 2, classes: 9, branches: 0, teamMembers: 0, youngPioneers: 237 },
      { grade: 3, classes: 7, branches: 0, teamMembers: 0, youngPioneers: 194 },
      { grade: 4, classes: 8, branches: 8, teamMembers: 150, youngPioneers: 0 },
      { grade: 5, classes: 8, branches: 8, teamMembers: 220, youngPioneers: 0 },
    ],
  },
  overviewText:
    'Liên đội Trường Tiểu học Thường Xuân là tổ chức Đội TNTP Hồ Chí Minh trong nhà trường, chịu sự chỉ đạo trực tiếp của Hội đồng Đội cấp xã và sự lãnh đạo, quản lý của Chi bộ, Ban Giám hiệu nhà trường.\n\n' +
    'Liên đội tổ chức hoạt động theo mô hình phù hợp với đặc điểm cấp tiểu học, trong đó:\n' +
    '• Khối 1, 2, 3: Tổ chức các lớp Nhi đồng, triển khai hoạt động Sao Nhi đồng theo chủ đề, chủ điểm.\n' +
    '• Khối 4, 5: Tổ chức các Chi đội, thực hiện chương trình rèn luyện đội viên và các phong trào thiếu nhi.\n' +
    '• Ban Chỉ huy Liên đội: Điều hành, phối hợp tổ chức các hoạt động Đội trong toàn trường.\n' +
    '• Giáo viên chủ nhiệm: Phối hợp với Tổng phụ trách Đội hướng dẫn, quản lý và tổ chức hoạt động tại các lớp.\n\n' +
    'Liên đội tập trung triển khai các phong trào thi đua, hoạt động giáo dục truyền thống, đạo đức, kỹ năng sống, bảo vệ môi trường, hoạt động trải nghiệm sáng tạo và xây dựng trường học thân thiện, học sinh tích cực.',
  currentSchoolYear: '2026 – 2027',
  logoUrl: APP_ASSETS.emblem,
  bannerUrl: APP_ASSETS.bannerPhoto,
  primaryRed: '#D71920',
  primaryNavy: '#123B80',
  primaryBlue: '#2563EB',
  setupCompleted: false,
};

export const STANDARD_COMPETITION_CRITERIA: Omit<CompetitionCriterion, 'id' | 'schoolYearId'>[] = [
  { name: 'Đi học đúng giờ', category: 'Nề nếp', maxScore: 10, type: 'standard', active: true },
  { name: 'Chuyên cần', category: 'Nề nếp', maxScore: 10, type: 'standard', active: true },
  { name: 'Đồng phục gọn gàng', category: 'Tác phong', maxScore: 10, type: 'standard', active: true },
  { name: 'Khăn quàng đỏ (đối với đội viên)', category: 'Nghi thức Đội', maxScore: 10, type: 'standard', active: true },
  { name: 'Vệ sinh lớp học', category: 'Vệ sinh', maxScore: 10, type: 'standard', active: true },
  { name: 'Vệ sinh khu vực được phân công', category: 'Vệ sinh', maxScore: 10, type: 'standard', active: true },
  { name: 'Xếp hàng ra vào lớp ngay ngắn', category: 'Nề nếp', maxScore: 10, type: 'standard', active: true },
  { name: 'Thể dục giữa giờ, múa hát sân trường', category: 'Hoạt động tập thể', maxScore: 10, type: 'standard', active: true },
  { name: 'Sinh hoạt Đội và Sao nhi đồng', category: 'Sinh hoạt Đội', maxScore: 10, type: 'standard', active: true },
  { name: 'Bảo vệ tài sản chung & thực hiện nội quy', category: 'Nội quy', maxScore: 10, type: 'standard', active: true },
  { name: 'Gương người tốt, việc tốt', category: 'Điểm cộng', maxScore: 20, type: 'bonus', active: true },
  { name: 'Thành tích nổi bật cấp trường/huyện/tỉnh', category: 'Điểm cộng', maxScore: 30, type: 'bonus', active: true },
  { name: 'Vi phạm nội quy tập thể (không ghi tên cá nhân HS)', category: 'Điểm trừ', maxScore: 20, type: 'deduction', active: true },
];

export const STANDARD_MOVEMENTS: string[] = [
  'Thiếu nhi Việt Nam thi đua làm theo 5 điều Bác Hồ dạy',
  'Nghìn việc tốt',
  'Kế hoạch nhỏ',
  'Đôi bạn cùng tiến',
  'Trường học xanh – sạch – đẹp',
  'Đền ơn đáp nghĩa',
  'Uống nước nhớ nguồn',
  'Nuôi heo đất',
  'Em yêu biển đảo quê hương',
  'An toàn giao thông',
  'Phòng chống đuối nước',
  'Bảo vệ môi trường',
];

export function createEmptyOfficialState(): AppDatabaseState {
  const syId = 'sy_2026_2027';
  return {
    school: { ...DEFAULT_SCHOOL_CONFIG },
    schoolYears: [
      {
        id: syId,
        name: '2026 – 2027',
        theme: 'Thiếu nhi Thường Xuân vững bước tiến vào kỷ nguyên số',
        startDate: '2026-09-05',
        endDate: '2027-05-31',
        status: 'active',
      },
    ],
    campuses: [],
    users: [],
    classes: [],
    students: [],
    teamStructure: [],
    competitionCriteria: STANDARD_COMPETITION_CRITERIA.map((c, idx) => ({
      ...c,
      id: `crit_${idx + 1}`,
      schoolYearId: syId,
    })),
    competitionScores: [],
    dutySchedules: [],
    workPlans: [],
    activities: [],
    achievements: [],
    documents: [],
    reports: [],
    notifications: [],
    auditLogs: [],
  };
}

/**
 * Dữ liệu DEMO hoàn toàn minh họa – tách biệt hoàn toàn với dữ liệu chính thức của nhà trường.
 * Không tự đặt tên giáo viên hay số liệu chính thức của Trường Tiểu học Thường Xuân.
 */
export function createDemoState(): AppDatabaseState {
  const syId = 'sy_2026_2027';
  const syNext = 'sy_2027_2028';

  const classes = [
    { id: 'cls_1a', code: '1A', name: '1A', grade: 1 as const, homeroomTeacher: 'GVCN Minh họa 1A', campusId: 'cp_chinh', campusName: 'Khu trung tâm (Minh họa)', schoolYearId: syId, branchName: 'Lớp Nhi đồng 1A', isTeamBranch: false },
    { id: 'cls_1b', code: '1B', name: '1B', grade: 1 as const, homeroomTeacher: 'GVCN Minh họa 1B', campusId: 'cp_chinh', campusName: 'Khu trung tâm (Minh họa)', schoolYearId: syId, branchName: 'Lớp Nhi đồng 1B', isTeamBranch: false },
    { id: 'cls_2a', code: '2A', name: '2A', grade: 2 as const, homeroomTeacher: 'GVCN Minh họa 2A', campusId: 'cp_chinh', campusName: 'Khu trung tâm (Minh họa)', schoolYearId: syId, branchName: 'Lớp Nhi đồng 2A', isTeamBranch: false },
    { id: 'cls_2b', code: '2B', name: '2B', grade: 2 as const, homeroomTeacher: 'GVCN Minh họa 2B', campusId: 'cp_chinh', campusName: 'Khu trung tâm (Minh họa)', schoolYearId: syId, branchName: 'Lớp Nhi đồng 2B', isTeamBranch: false },
    { id: 'cls_3a', code: '3A', name: '3A', grade: 3 as const, homeroomTeacher: 'GVCN Minh họa 3A', campusId: 'cp_chinh', campusName: 'Điểm trường chính', schoolYearId: syId, branchName: 'Lớp Nhi đồng 3A', isTeamBranch: false },
    { id: 'cls_3b', code: '3B', name: '3B', grade: 3 as const, homeroomTeacher: 'GVCN Minh họa 3B', campusId: 'cp_chinh', campusName: 'Điểm trường chính', schoolYearId: syId, branchName: 'Lớp Nhi đồng 3B', isTeamBranch: false },
    { id: 'cls_4a', code: '4A', name: '4A', grade: 4 as const, homeroomTeacher: 'GVCN Minh họa 4A', campusId: 'cp_chinh', campusName: 'Điểm trường chính', schoolYearId: syId, branchName: 'Chi đội 4A', isTeamBranch: true },
    { id: 'cls_4b', code: '4B', name: '4B', grade: 4 as const, homeroomTeacher: 'GVCN Minh họa 4B', campusId: 'cp_chinh', campusName: 'Điểm trường chính', schoolYearId: syId, branchName: 'Chi đội 4B', isTeamBranch: true },
    { id: 'cls_5a', code: '5A', name: '5A', grade: 5 as const, homeroomTeacher: 'GVCN Minh họa 5A', campusId: 'cp_chinh', campusName: 'Điểm trường chính', schoolYearId: syId, branchName: 'Chi đội 5A', isTeamBranch: true },
    { id: 'cls_5b', code: '5B', name: '5B', grade: 5 as const, homeroomTeacher: 'GVCN Minh họa 5B', campusId: 'cp_chinh', campusName: 'Điểm trường chính', schoolYearId: syId, branchName: 'Chi đội 5B', isTeamBranch: true },
  ];

  // Deterministic illustrative students (30 students across 10 classes = 3 per class)
  const sampleFirstNames = [
    'An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Hải', 'Hân', 'Huy', 'Khánh', 'Lan',
    'Linh', 'Long', 'Mai', 'Minh', 'My', 'Nam', 'Ngọc', 'Nhi', 'Phong', 'Phúc',
    'Quân', 'Quỳnh', 'Sơn', 'Thảo', 'Thịnh', 'Thư', 'Trang', 'Trung', 'Tú', 'Vy',
  ];
  const sampleLastNames = ['Nguyễn', 'Lê', 'Trần', 'Phạm', 'Hoàng', 'Vũ', 'Lương', 'Cầm', 'Hà', 'Đỗ'];

  const students = classes.flatMap((cls, cIdx) =>
    [0, 1, 2].map((sIdx) => {
      const idx = cIdx * 3 + sIdx;
      const gender: 'Nam' | 'Nữ' = idx % 2 === 0 ? 'Nữ' : 'Nam';
      const last = sampleLastNames[idx % sampleLastNames.length];
      const middle = gender === 'Nữ' ? 'Thị' : 'Văn';
      const first = sampleFirstNames[idx % sampleFirstNames.length];
      const memberStatus: 'doi_vien' | 'nhi_dong' | 'chua_xac_dinh' =
        cls.grade >= 4
          ? 'doi_vien'
          : cls.grade === 3
          ? sIdx === 0
            ? 'doi_vien'
            : sIdx === 1
            ? 'nhi_dong'
            : 'chua_xac_dinh'
          : 'nhi_dong';

      const admissionStatus: 'none' | 'planned' | 'eligible' | 'admitted' =
        memberStatus === 'doi_vien'
          ? 'admitted'
          : cls.grade === 3 && sIdx === 1
          ? 'eligible'
          : cls.grade === 3 && sIdx === 2
          ? 'planned'
          : 'none';

      return {
        id: `demo_st_${idx + 1}`,
        studentCode: `DEMO-${String(idx + 1).padStart(3, '0')}`,
        fullName: `${last} ${middle} ${first} (Mẫu)`,
        birthDate: `${2021 - cls.grade}-${String((idx % 12) + 1).padStart(2, '0')}-${String((idx % 20) + 5).padStart(2, '0')}`,
        gender,
        classId: cls.id,
        className: cls.name,
        grade: cls.grade,
        ethnicity: idx % 5 === 0 ? 'Thái' : 'Kinh',
        memberStatus,
        admissionStatus,
        admissionDate: memberStatus === 'doi_vien' ? '2026-03-26' : '',
        teamRole:
          cls.grade === 5 && sIdx === 0
            ? 'Liên đội trưởng (Mẫu)'
            : cls.grade >= 3 && sIdx === 0
            ? 'Chi đội trưởng'
            : memberStatus === 'doi_vien'
            ? 'Đội viên'
            : 'Nhi đồng',
        starGroupName:
          memberStatus === 'nhi_dong'
            ? cls.grade === 1
              ? 'Sao Chăm Ngoan'
              : cls.grade === 2
              ? 'Sao Đoàn Kết'
              : 'Sao Sẵn Sàng'
            : '',
        trainingResult:
          memberStatus === 'doi_vien'
            ? sIdx === 0
              ? 'Hoàn thành xuất sắc'
              : 'Hoàn thành tốt'
            : 'Chăm ngoan',
        achievements: sIdx === 0 ? 'Tích cực tham gia phong trào Kế hoạch nhỏ' : '',
        notes: 'Hồ sơ minh họa chế độ DEMO',
        schoolYearId: syId,
        archived: false,
      };
    })
  );

  // Scores across weeks 1..4 for every class
  const competitionScores = [1, 2, 3, 4].flatMap((week) =>
    classes.map((cls, cIdx) => {
      const baseScore = 94 + ((cIdx + week) % 7);
      const bonusScore = ((cIdx * 3 + week * 2) % 4) * 5;
      const deductionScore = (cIdx + week) % 5 === 0 ? 3 : 0;
      const totalScore = baseScore + bonusScore - deductionScore;
      return {
        id: `demo_sc_w${week}_${cls.id}`,
        classId: cls.id,
        className: cls.name,
        grade: cls.grade,
        weekNumber: week,
        month: week <= 2 ? 9 : 10,
        semester: 1 as const,
        date: week <= 2 ? `2026-09-${String(week * 7 + 5).padStart(2, '0')}` : `2026-10-${String((week - 2) * 7 + 3).padStart(2, '0')}`,
        baseScore,
        bonusScore,
        deductionScore,
        totalScore,
        note: bonusScore >= 10 ? 'Tập thể nề nếp tốt, vệ sinh sạch đẹp, xếp hàng đều.' : 'Thực hiện ổn định nội quy nhà trường.',
        status: week <= 3 ? ('approved' as const) : ('submitted' as const),
        recordedBy: 'demo_saodo',
        recorderName: 'Đội Sao đỏ trực tuần (Mẫu)',
        schoolYearId: syId,
      };
    })
  );

  return {
    school: {
      ...DEFAULT_SCHOOL_CONFIG,
      setupCompleted: true,
    },
    schoolYears: [
      {
        id: syId,
        name: '2026 – 2027',
        theme: 'Thiếu nhi Thường Xuân – Kết nối, Chuyển đổi số, Sáng tạo, Tiến bước',
        startDate: '2026-09-05',
        endDate: '2027-05-31',
        status: 'active',
      },
      {
        id: syNext,
        name: '2027 – 2028',
        theme: 'Dự kiến năm học tiếp theo',
        startDate: '2027-09-05',
        endDate: '2028-05-31',
        status: 'upcoming',
      },
    ],
    campuses: [
      {
        id: 'cp_chinh',
        name: 'Điểm trường chính (Khu trung tâm)',
        address: 'Xã Thường Xuân, tỉnh Thanh Hóa',
        inCharge: 'Hiệu trưởng Nguyễn Thị Hà',
        isMain: true,
      },
      {
        id: 'cp_2',
        name: 'Điểm trường số 2',
        address: 'Xã Thường Xuân, tỉnh Thanh Hóa',
        inCharge: 'Phó Hiệu trưởng Lê Văn Hải',
        isMain: false,
      },
      {
        id: 'cp_3',
        name: 'Điểm trường số 3',
        address: 'Xã Thường Xuân, tỉnh Thanh Hóa',
        inCharge: 'Phó Hiệu trưởng Trịnh Thị Yến',
        isMain: false,
      },
    ],
    users: [
      {
        uid: 'demo_admin',
        displayName: 'Quản trị viên (DEMO)',
        email: 'hoplv.thttthuongxuan@gmail.com',
        role: 'admin',
        assignedClassIds: [],
        active: true,
      },
      {
        uid: 'demo_tpt',
        displayName: 'Lê Minh Huy (TPT Đội)',
        email: 'Leminhhuy242@gmail.com',
        phone: '0373922456',
        role: 'tpt',
        assignedClassIds: [],
        active: true,
      },
      {
        uid: 'demo_bgh',
        displayName: 'Ban Giám hiệu (DEMO)',
        email: 'bgh.demo@ththuongxuan.edu.vn',
        role: 'bgh',
        assignedClassIds: [],
        active: true,
      },
      {
        uid: 'demo_gvcn',
        displayName: 'GVCN Lớp 4A (DEMO)',
        email: 'gvcn4a.demo@ththuongxuan.edu.vn',
        role: 'gvcn',
        assignedClassIds: ['cls_4a'],
        active: true,
      },
      {
        uid: 'demo_bch',
        displayName: 'Liên đội trưởng (DEMO)',
        email: 'bch.demo@ththuongxuan.edu.vn',
        role: 'bch',
        assignedClassIds: [],
        active: true,
      },
      {
        uid: 'demo_saodo',
        displayName: 'Đội Sao đỏ trực tuần (DEMO)',
        email: 'saodo.demo@ththuongxuan.edu.vn',
        role: 'sao_do',
        assignedClassIds: [],
        active: true,
      },
    ],
    classes,
    students,
    teamStructure: [
      {
        id: 'ts_bch_1',
        recordType: 'bch_lien_doi',
        title: 'Liên đội trưởng (Mẫu)',
        subtitle: 'Chi đội 5A',
        classId: 'cls_5a',
        leaderName: 'Nguyễn Thị Thư (Mẫu)',
        deputyName: 'Phụ trách chung toàn Liên đội',
        supervisorName: 'Tổng phụ trách Đội (Mẫu)',
        schedule: 'Họp giao ban thứ Sáu hằng tuần',
        content: 'Điều hành trực cờ, tổng hợp báo cáo chi đội, hỗ trợ tổ chức lễ chào cờ đầu tuần.',
        status: 'Đang hoạt động',
        schoolYearId: syId,
      },
      {
        id: 'ts_bch_2',
        recordType: 'bch_lien_doi',
        title: 'Liên đội phó phụ trách Thi đua (Mẫu)',
        subtitle: 'Chi đội 5B',
        classId: 'cls_5b',
        leaderName: 'Lê Văn Trung (Mẫu)',
        deputyName: 'Phụ trách Sao đỏ & Nề nếp',
        supervisorName: 'Tổng phụ trách Đội (Mẫu)',
        schedule: 'Tổng hợp sổ Sao đỏ chiều thứ Sáu',
        content: 'Phân công lịch trực Sao đỏ, kiểm tra vệ sinh và tổng hợp bảng điểm gửi TPT duyệt.',
        status: 'Đang hoạt động',
        schoolYearId: syId,
      },
      {
        id: 'ts_bch_3',
        recordType: 'bch_lien_doi',
        title: 'Ủy viên BCH phụ trách Văn nghệ – Phong trào (Mẫu)',
        subtitle: 'Chi đội 4A',
        classId: 'cls_4a',
        leaderName: 'Trần Thị Quỳnh (Mẫu)',
        deputyName: 'Phụ trách phát thanh măng non',
        supervisorName: 'Tổng phụ trách Đội (Mẫu)',
        schedule: 'Phát thanh măng non thứ Tư hằng tuần',
        content: 'Biên tập bản tin măng non, tuyên truyền gương người tốt việc tốt và các ngày lễ lớn.',
        status: 'Đang hoạt động',
        schoolYearId: syId,
      },
      {
        id: 'ts_sao_1',
        recordType: 'sao_nhi_dong',
        title: 'Sao Chăm Ngoan',
        subtitle: 'Khối 1 – Lớp 1A & 1B',
        classId: 'cls_1a',
        leaderName: 'Nhi đồng trưởng Sao 1 (Mẫu)',
        deputyName: '12 thành viên (Minh họa)',
        supervisorName: 'Đội viên phụ trách Sao (Chi đội 5A)',
        schedule: 'Thứ Sáu, tiết sinh hoạt lớp',
        content: 'Chủ điểm tháng 9–10: Vui bước tới trường – Kính yêu thầy cô, giữ gìn vệ sinh cá nhân.',
        status: 'Đang sinh hoạt',
        schoolYearId: syId,
      },
      {
        id: 'ts_sao_2',
        recordType: 'sao_nhi_dong',
        title: 'Sao Đoàn Kết',
        subtitle: 'Khối 2 – Lớp 2A & 2B',
        classId: 'cls_2a',
        leaderName: 'Nhi đồng trưởng Sao 2 (Mẫu)',
        deputyName: '14 thành viên (Minh họa)',
        supervisorName: 'Đội viên phụ trách Sao (Chi đội 5B)',
        schedule: 'Thứ Sáu, tiết sinh hoạt lớp',
        content: 'Chủ điểm: Em yêu trường lớp – Thi đua nói lời hay, làm việc tốt.',
        status: 'Đang sinh hoạt',
        schoolYearId: syId,
      },
      {
        id: 'ts_sao_3',
        recordType: 'sao_nhi_dong',
        title: 'Sao Sẵn Sàng',
        subtitle: 'Khối 3 – Chuẩn bị kết nạp Đội',
        classId: 'cls_3a',
        leaderName: 'Nhi đồng trưởng Sao 3 (Mẫu)',
        deputyName: '10 thành viên dự bị (Minh họa)',
        supervisorName: 'Đội viên phụ trách Sao (Chi đội 4A)',
        schedule: 'Thứ Năm hằng tuần',
        content: 'Tìm hiểu lịch sử Đội TNTP Hồ Chí Minh, tập thắt khăn quàng đỏ và hát Quốc ca, Đội ca.',
        status: 'Đang bồi dưỡng',
        schoolYearId: syId,
      },
      {
        id: 'ts_pt_1',
        recordType: 'phu_trach',
        title: 'Giáo viên – Tổng phụ trách Đội',
        subtitle: 'Trình độ: Đại học sư phạm Âm nhạc · SĐT: 0373922456 · Leminhhuy242@gmail.com',
        leaderName: 'Lê Minh Huy',
        deputyName: 'Tổng phụ trách toàn Liên đội',
        supervisorName: 'Ban Giám hiệu Trường Tiểu học Thường Xuân',
        schedule: 'Năm học 2026 – 2027',
        content: 'Tham mưu, xây dựng kế hoạch, tổ chức và triển khai công tác Đội và phong trào thiếu nhi trong nhà trường.',
        status: 'Đang công tác',
        schoolYearId: syId,
      },
      {
        id: 'ts_pt_2',
        recordType: 'phu_trach',
        title: 'Giáo viên phụ trách Chi đội (Khối 4, 5)',
        subtitle: '16 Chi đội trực thuộc (Khối 4: 8 Chi đội, Khối 5: 8 Chi đội)',
        leaderName: 'Các giáo viên chủ nhiệm khối 4, 5',
        deputyName: '16 GVCN phụ trách Chi đội',
        supervisorName: 'Tổng phụ trách Đội Lê Minh Huy',
        schedule: 'Theo lịch sinh hoạt Chi đội',
        content: 'Hướng dẫn sinh hoạt Chi đội, thực hiện chương trình rèn luyện đội viên và các phong trào thiếu nhi.',
        status: 'Đang công tác',
        schoolYearId: syId,
      },
      {
        id: 'ts_pt_3',
        recordType: 'phu_trach',
        title: 'Giáo viên phụ trách lớp Nhi đồng (Khối 1, 2, 3)',
        subtitle: '23 lớp Nhi đồng (Khối 1: 7 lớp, Khối 2: 9 lớp, Khối 3: 7 lớp) · 46 Phụ trách Sao',
        leaderName: 'Các giáo viên chủ nhiệm khối 1, 2, 3',
        deputyName: '23 GVCN phụ trách lớp Nhi đồng',
        supervisorName: 'Tổng phụ trách Đội Lê Minh Huy',
        schedule: 'Theo lịch sinh hoạt Sao Nhi đồng',
        content: 'Triển khai hoạt động Sao Nhi đồng theo chủ đề, chủ điểm và bồi dưỡng nhi đồng chuẩn bị kết nạp Đội.',
        status: 'Đang công tác',
        schoolYearId: syId,
      },
      {
        id: 'ts_dh_1',
        recordType: 'dai_hoi',
        title: 'Đại hội Liên đội nhiệm kỳ năm học 2026 – 2027',
        subtitle: 'Nghị quyết & Phương hướng công tác Đội',
        leaderName: 'Đoàn Chủ tịch Đại hội (Mẫu)',
        deputyName: 'Thư ký Đại hội (Mẫu)',
        supervisorName: 'Ban Giám hiệu & Hội đồng Đội xã',
        schedule: 'Tháng 10/2026',
        content: 'Thông qua báo cáo tổng kết năm học trước, đề ra 10 chỉ tiêu trọng tâm năm học 2026 – 2027 và bầu Ban Chỉ huy Liên đội nhiệm kỳ mới.',
        status: 'Đã tổ chức',
        schoolYearId: syId,
      },
    ],
    competitionCriteria: STANDARD_COMPETITION_CRITERIA.map((c, idx) => ({
      ...c,
      id: `crit_${idx + 1}`,
      schoolYearId: syId,
    })),
    competitionScores,
    dutySchedules: [
      {
        id: 'duty_1',
        weekNumber: 4,
        shift: 'Ca sáng (6h45 – 7h15)',
        area: 'Cổng trường & Sân cờ',
        dutyTeam: 'Nhóm Sao đỏ 1 (Chi đội 5A)',
        targetClasses: 'Khối 1, Khối 2',
        status: 'completed',
        schoolYearId: syId,
      },
      {
        id: 'duty_2',
        weekNumber: 4,
        shift: 'Giờ ra chơi & Chuyển tiết',
        area: 'Hành lang dãy nhà học & Vườn hoa',
        dutyTeam: 'Nhóm Sao đỏ 2 (Chi đội 5B)',
        targetClasses: 'Khối 3, Khối 4, Khối 5',
        status: 'scheduled',
        schoolYearId: syId,
      },
    ],
    workPlans: [
      {
        id: 'wp_1',
        planType: 'tpt_year',
        title: 'Kế hoạch công tác Đội và phong trào thiếu nhi năm học 2026 – 2027',
        periodLabel: 'Cả năm học',
        assignee: 'Tổng phụ trách Đội',
        dueDate: '2026-09-15',
        progress: 100,
        status: 'completed',
        content: 'Xây dựng khung chương trình 9 tháng, hệ thống hóa sổ sách điện tử trên Sổ Liên Đội 4.0.',
        evidenceNote: 'Đã trình Ban Giám hiệu ký duyệt',
        schoolYearId: syId,
      },
      {
        id: 'wp_2',
        planType: 'program_target',
        title: '100% chi đội và lớp nhi đồng ứng dụng chấm điểm thi đua số hằng tuần',
        periodLabel: 'Chỉ tiêu trọng tâm 01',
        assignee: 'BCH Liên đội & Sao đỏ',
        dueDate: '2026-10-30',
        progress: 85,
        status: 'in_progress',
        content: 'Cập nhật sổ Sao đỏ trực tuyến và trình chiếu bảng xếp hạng giờ chào cờ sáng thứ Hai.',
        evidenceNote: 'Đã triển khai ổn định 4 tuần đầu',
        schoolYearId: syId,
      },
      {
        id: 'wp_3',
        planType: 'program_target',
        title: '100% học sinh khối 3 đủ điều kiện được bồi dưỡng và kết nạp Đội viên',
        periodLabel: 'Chỉ tiêu trọng tâm 02',
        assignee: 'TPT & GVCN Khối 3',
        dueDate: '2027-03-26',
        progress: 55,
        status: 'in_progress',
        content: 'Tổ chức lớp cảm tình Đội, kiểm tra thực hành nghi thức và tổ chức Lễ kết nạp dịp 26/3.',
        evidenceNote: 'Đang theo dõi danh sách dự kiến',
        schoolYearId: syId,
      },
      {
        id: 'wp_4',
        planType: 'tpt_month',
        title: 'Kế hoạch hoạt động tháng 10: Chăm ngoan học giỏi – Đại hội Liên đội',
        periodLabel: 'Tháng 10/2026',
        assignee: 'Tổng phụ trách Đội',
        dueDate: '2026-10-31',
        progress: 70,
        status: 'in_progress',
        content: 'Tổ chức Đại hội Chi đội mẫu, Đại hội Liên đội, phát động phong trào Đôi bạn cùng tiến.',
        evidenceNote: 'Đang hoàn thiện biên bản Đại hội',
        schoolYearId: syId,
      },
      {
        id: 'wp_5',
        planType: 'tpt_week',
        title: 'Công tác tuần 4: Tổng hợp thi đua tháng 9 & sinh hoạt dưới cờ chủ điểm An toàn giao thông',
        periodLabel: 'Tuần 4',
        assignee: 'TPT & Đội Sao đỏ',
        dueDate: '2026-10-10',
        progress: 60,
        status: 'in_progress',
        content: 'Duyệt điểm thi đua tuần 4, tuyên dương 02 gương việc tốt dưới cờ, kiểm tra vệ sinh bồn hoa.',
        evidenceNote: 'Kịch bản chào cờ đã soạn thảo',
        schoolYearId: syId,
      },
      {
        id: 'wp_6',
        planType: 'tpt_log',
        title: 'Nhật ký công tác: Tập huấn đội ngũ Sao đỏ và BCH Liên đội',
        periodLabel: 'Tuần 3',
        assignee: 'Tổng phụ trách Đội',
        dueDate: '2026-09-26',
        progress: 100,
        status: 'completed',
        content: 'Hướng dẫn cách ghi nhận nề nếp khách quan, văn minh, tuyệt đối không nêu tên cá nhân học sinh vi phạm trước toàn trường.',
        evidenceNote: 'Có danh sách tham dự và ảnh minh chứng',
        schoolYearId: syId,
      },
    ],
    activities: [
      {
        id: 'act_1',
        activityType: 'event',
        title: 'Lễ Khai giảng năm học 2026 – 2027 & Chào đón học sinh lớp 1',
        date: '2026-09-05',
        month: 9,
        location: 'Sân trường Tiểu học Thường Xuân',
        participants: 'Toàn thể cán bộ, giáo viên và học sinh',
        organizer: 'Ban Giám hiệu & Liên đội',
        status: 'completed',
        summary: 'Tổ chức trang trọng lễ đón học sinh lớp 1, đánh trống khai trường và phát động thi đua năm học mới.',
        script: '1. Ổn định tổ chức – Đón học sinh lớp 1.\n2. Chào cờ, hát Quốc ca, Đội ca.\n3. Đọc thư Chủ tịch nước & diễn văn khai giảng.',
        schoolYearId: syId,
      },
      {
        id: 'act_2',
        activityType: 'event',
        title: 'Vui hội Trăng rằm – Tết Trung thu cho em',
        date: '2026-09-24',
        month: 9,
        location: 'Sân trường',
        participants: 'Toàn Liên đội',
        organizer: 'Liên đội & Đoàn thanh niên',
        status: 'completed',
        summary: 'Trao quà trung thu cho học sinh có hoàn cảnh khó khăn, thi bày mâm ngũ quả và rước đèn.',
        script: 'MC giới thiệu sự tích chú Cuội – chị Hằng, trao quà yêu thương, biểu diễn văn nghệ các khối.',
        schoolYearId: syId,
      },
      {
        id: 'act_3',
        activityType: 'movement',
        title: 'Phong trào Trường học xanh – sạch – đẹp & Kế hoạch nhỏ',
        date: '2026-10-08',
        month: 10,
        location: 'Vườn trường & các chi đội',
        participants: 'Tất cả 10 lớp khối 1–5',
        organizer: 'Liên đội Trường TH Thường Xuân',
        status: 'ongoing',
        summary: 'Mỗi chi đội chăm sóc 01 công trình măng non bồn hoa và thu gom giấy vụn gây quỹ hỗ trợ bạn nghèo.',
        script: '',
        schoolYearId: syId,
      },
      {
        id: 'act_4',
        activityType: 'flag_salute',
        title: 'Sinh hoạt dưới cờ tuần 4: An toàn giao thông – Cổng trường em an toàn',
        date: '2026-10-12',
        month: 10,
        location: 'Sân cờ nhà trường',
        participants: 'Toàn Liên đội',
        organizer: 'Chi đội 5A trực tuần',
        status: 'upcoming',
        summary: 'Đánh giá thi đua tuần 3, trao cờ thi đua nhất tuần, tiểu phẩm tuyên truyền đội mũ bảo hiểm đạt chuẩn.',
        script: 'I. Nghi lễ chào cờ.\nII. Nhận xét thi đua tuần qua & trình chiếu Top 3.\nIII. Tuyên dương Gương người tốt, việc tốt.\nIV. Tiểu phẩm ATGT của Chi đội 5A.\nV. Triển khai nhiệm vụ tuần mới.',
        schoolYearId: syId,
      },
      {
        id: 'act_5',
        activityType: 'event',
        title: 'Hội diễn văn nghệ chào mừng Ngày Nhà giáo Việt Nam 20/11',
        date: '2026-11-19',
        month: 11,
        location: 'Sân khấu ngoài trời',
        participants: 'Các chi đội và lớp nhi đồng',
        organizer: 'Liên đội & Công đoàn',
        status: 'upcoming',
        summary: 'Hội thi văn nghệ tri ân thầy cô và phát động tuần học tốt – bông hoa điểm 10.',
        script: '',
        schoolYearId: syId,
      },
      {
        id: 'act_6',
        activityType: 'movement',
        title: 'Phong trào Thiếu nhi Thường Xuân thi đua làm theo 5 điều Bác Hồ dạy',
        date: '2026-09-10',
        month: 9,
        location: 'Toàn trường',
        participants: 'Toàn Liên đội',
        organizer: 'Tổng phụ trách Đội',
        status: 'ongoing',
        summary: 'Xây dựng góc 5 điều Bác Hồ dạy tại lớp học, lồng ghép trong sinh hoạt Sao và chi đội hằng tuần.',
        script: '',
        schoolYearId: syId,
      },
      {
        id: 'act_7',
        activityType: 'event',
        title: 'Ngày hội Thiếu nhi vui khỏe – Tiến bước lên Đoàn 26/3',
        date: '2027-03-26',
        month: 3,
        location: 'Sân trường',
        participants: 'Toàn Liên đội',
        organizer: 'Liên đội',
        status: 'upcoming',
        summary: 'Đồng diễn sân trường, Lễ kết nạp đội viên mới và trò chơi dân gian.',
        script: '',
        schoolYearId: syId,
      },
    ],
    achievements: [
      {
        id: 'ach_1',
        recordType: 'good_deed',
        recipientName: 'Lương Văn Hải (Mẫu)',
        className: '4A',
        title: 'Nhặt được đồ dùng học tập và trả lại bạn đánh rơi',
        description: 'Trong giờ ra chơi ngày 22/09/2026, em đã nhặt được hộp bút cùng thẻ học sinh tại sân trường và gửi trực tiếp phòng Đội trao trả bạn.',
        date: '2026-09-22',
        decisionNumber: 'TD-01/LĐ',
        awardLevel: 'Tuyên dương dưới cờ',
        verifiedBy: 'Tổng phụ trách Đội (Mẫu)',
        approvedForDisplay: true,
        schoolYearId: syId,
      },
      {
        id: 'ach_2',
        recordType: 'good_deed',
        recipientName: 'Nguyễn Thị An (Mẫu)',
        className: '5A',
        title: 'Giúp bạn cùng tiến trong học tập môn Toán và Tiếng Việt',
        description: 'Tích cực kèm cặp, hỗ trợ bạn cùng bàn tiến bộ rõ rệt trong tháng 9/2026.',
        date: '2026-09-28',
        decisionNumber: 'TD-02/LĐ',
        awardLevel: 'Tuyên dương cấp Liên đội',
        verifiedBy: 'GVCN Minh họa 5A',
        approvedForDisplay: true,
        schoolYearId: syId,
      },
      {
        id: 'ach_3',
        recordType: 'award_collective',
        recipientName: 'Chi đội 5A',
        className: '5A',
        title: 'Tập thể xuất sắc nhất thi đua tháng 9/2026',
        description: 'Dẫn đầu nề nếp, vệ sinh công trình măng non và tham gia đầy đủ hoạt động Trung thu.',
        date: '2026-09-30',
        decisionNumber: 'QĐ-05/LĐ',
        awardLevel: 'Cờ thi đua Liên đội',
        verifiedBy: 'Ban Giám hiệu',
        approvedForDisplay: true,
        schoolYearId: syId,
      },
    ],
    documents: [
      {
        id: 'doc_1',
        docType: 'official_doc',
        code: '01/KH-LĐTX',
        title: 'Kế hoạch công tác Đội và phong trào thiếu nhi năm học 2026 – 2027',
        category: 'Kế hoạch',
        issuedBy: 'Liên đội Trường TH Thường Xuân',
        date: '2026-09-08',
        fileFormat: 'DOCX',
        albumName: '',
        imageUrl: '',
        content: 'Kế hoạch triển khai chương trình năm học 2026 – 2027 với 4 nhóm nhiệm vụ trọng tâm và chuyển đổi số hồ sơ Đội.',
        trashed: false,
        schoolYearId: syId,
      },
      {
        id: 'doc_2',
        docType: 'minutes',
        code: '02/BB-BCH',
        title: 'Biên bản họp Ban Chỉ huy Liên đội tháng 9/2026',
        category: 'Biên bản họp',
        issuedBy: 'Ban Chỉ huy Liên đội',
        date: '2026-09-18',
        fileFormat: 'PDF',
        albumName: '',
        imageUrl: '',
        content: 'Thống nhất lịch trực Sao đỏ, tiêu chí thi đua tuần và phân công chuẩn bị Đại hội Liên đội.',
        trashed: false,
        schoolYearId: syId,
      },
      {
        id: 'doc_3',
        docType: 'archive',
        code: 'HS-01/2026',
        title: 'Hồ sơ quy chế chấm điểm thi đua và bảo vệ dữ liệu học sinh',
        category: 'Hồ sơ thi đua',
        issuedBy: 'Liên đội Trường TH Thường Xuân',
        date: '2026-09-10',
        fileFormat: 'PDF',
        albumName: '',
        imageUrl: '',
        content: 'Quy định điểm chuẩn, điểm cộng, điểm trừ theo tập thể lớp, cam kết không công khai vi phạm cá nhân học sinh.',
        trashed: false,
        schoolYearId: syId,
      },
      {
        id: 'doc_4',
        docType: 'photo_evidence',
        code: 'IMG-01',
        title: 'Đội viên Trường Tiểu học Thường Xuân trong ngày tựu trường',
        category: 'Khai giảng & Hoạt động Đội',
        issuedBy: 'Liên đội',
        date: '2026-09-05',
        fileFormat: 'JPG',
        albumName: 'Hoạt động Đội 2026 – 2027',
        imageUrl: APP_ASSETS.bannerPhoto,
        content: 'Ảnh minh họa hoạt động thiếu nhi đeo khăn quàng đỏ tại sân trường.',
        trashed: false,
        schoolYearId: syId,
      },
      {
        id: 'doc_5',
        docType: 'photo_evidence',
        code: 'IMG-02',
        title: 'Công trình măng non – Chăm sóc vườn trường xanh sạch đẹp',
        category: 'Trường học xanh – sạch – đẹp',
        issuedBy: 'Liên đội',
        date: '2026-09-20',
        fileFormat: 'JPG',
        albumName: 'Phong trào Kế hoạch nhỏ',
        imageUrl: APP_ASSETS.galleryGreenSchool,
        content: 'Đội viên các chi đội trồng cây xanh và chăm sóc bồn hoa trong khuôn viên nhà trường.',
        trashed: false,
        schoolYearId: syId,
      },
    ],
    reports: [],
    notifications: [
      {
        id: 'notif_1',
        title: 'Nhắc lịch duyệt điểm thi đua tuần 4',
        message: 'Đội Sao đỏ đã nộp phiếu chấm điểm tuần 4. Đề nghị Tổng phụ trách Đội kiểm tra và xác nhận trước 7h00 thứ Hai để trình chiếu chào cờ.',
        priority: 'important',
        dueDate: '2026-10-11',
        schoolYearId: syId,
        createdAt: '2026-10-09T09:00:00Z',
      },
      {
        id: 'notif_2',
        title: 'Rà soát danh sách học sinh khối 3 dự kiến kết nạp Đội',
        message: 'Các thầy cô GVCN khối 3 cập nhật nhận xét rèn luyện để Liên đội tổ chức lớp bồi dưỡng cảm tình Đội.',
        priority: 'normal',
        dueDate: '2026-10-20',
        schoolYearId: syId,
        createdAt: '2026-10-08T08:00:00Z',
      },
    ],
    auditLogs: [
      {
        id: 'log_1',
        actorUid: 'demo_admin',
        actorName: 'Quản trị viên (DEMO)',
        actorRole: 'admin',
        action: 'KHỞI TẠO',
        module: 'Hệ thống',
        detail: 'Khởi tạo không gian trải nghiệm DEMO tách biệt với cơ sở dữ liệu chính thức.',
        createdAt: '2026-09-05T07:30:00Z',
      },
    ],
  };
}
