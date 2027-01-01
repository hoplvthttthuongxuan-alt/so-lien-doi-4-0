import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeClassRankings,
  computeDashboardStats,
  computeGradeChartData,
  generateFactualReportText,
  hasPermission,
  validateImportRows,
} from './analytics';
import { AppDatabaseState } from '../types/domain';

function createFixtureState(): AppDatabaseState {
  return {
    school: {
      id: 'main',
      name: 'Trường Tiểu học Thường Xuân',
      teamName: 'Liên đội Trường Tiểu học Thường Xuân',
      address: 'Xã Thường Xuân, tỉnh Thanh Hóa',
      slogan: 'Kết nối – Chuyển đổi số – Sáng tạo – Tiến bước.',
      tptName: 'TPT Mẫu',
      principalName: 'Hiệu trưởng Mẫu',
      currentSchoolYear: '2026 – 2027',
      logoUrl: '',
      bannerUrl: '',
      primaryRed: '#D71920',
      primaryNavy: '#123B80',
      primaryBlue: '#2563EB',
      setupCompleted: true,
    },
    schoolYears: [
      {
        id: 'sy_2026_2027',
        name: '2026 – 2027',
        theme: 'Thiếu nhi Thường Xuân thi đua làm theo 5 điều Bác Hồ dạy',
        startDate: '2026-09-05',
        endDate: '2027-05-31',
        status: 'active',
      },
    ],
    campuses: [],
    users: [],
    classes: [
      {
        id: 'c1',
        code: '1A',
        name: '1A',
        grade: 1,
        homeroomTeacher: 'GV 1A',
        campusId: 'cp1',
        campusName: 'Khu chính',
        schoolYearId: 'sy_2026_2027',
        branchName: 'Lớp Nhi đồng 1A',
        isTeamBranch: false,
      },
      {
        id: 'c4',
        code: '4A',
        name: '4A',
        grade: 4,
        homeroomTeacher: 'GV 4A',
        campusId: 'cp1',
        campusName: 'Khu chính',
        schoolYearId: 'sy_2026_2027',
        branchName: 'Chi đội 4A',
        isTeamBranch: true,
      },
      {
        id: 'c5',
        code: '5A',
        name: '5A',
        grade: 5,
        homeroomTeacher: 'GV 5A',
        campusId: 'cp1',
        campusName: 'Khu chính',
        schoolYearId: 'sy_2026_2027',
        branchName: 'Chi đội 5A',
        isTeamBranch: true,
      },
    ],
    students: [
      {
        id: 's1',
        studentCode: 'HS001',
        fullName: 'Học sinh A',
        birthDate: '2020-01-10',
        gender: 'Nữ',
        classId: 'c1',
        className: '1A',
        grade: 1,
        ethnicity: 'Kinh',
        memberStatus: 'nhi_dong',
        admissionStatus: 'none',
        admissionDate: '',
        teamRole: '',
        starGroupName: 'Sao Chăm Ngoan',
        trainingResult: '',
        achievements: '',
        notes: '',
        schoolYearId: 'sy_2026_2027',
      },
      {
        id: 's2',
        studentCode: 'HS002',
        fullName: 'Học sinh B',
        birthDate: '2017-03-12',
        gender: 'Nam',
        classId: 'c4',
        className: '4A',
        grade: 4,
        ethnicity: 'Thái',
        memberStatus: 'doi_vien',
        admissionStatus: 'admitted',
        admissionDate: '2026-03-26',
        teamRole: 'Chi đội trưởng',
        starGroupName: '',
        trainingResult: 'Hoàn thành tốt',
        achievements: '',
        notes: '',
        schoolYearId: 'sy_2026_2027',
      },
      {
        id: 's3',
        studentCode: 'HS003',
        fullName: 'Học sinh C',
        birthDate: '2016-06-15',
        gender: 'Nữ',
        classId: 'c5',
        className: '5A',
        grade: 5,
        ethnicity: 'Kinh',
        memberStatus: 'chua_xac_dinh',
        admissionStatus: 'planned',
        admissionDate: '',
        teamRole: '',
        starGroupName: '',
        trainingResult: '',
        achievements: '',
        notes: '',
        schoolYearId: 'sy_2026_2027',
      },
    ],
    teamStructure: [
      {
        id: 't1',
        recordType: 'sao_nhi_dong',
        title: 'Sao Chăm Ngoan',
        subtitle: 'Lớp 1A',
        leaderName: 'Trưởng Sao 1',
        deputyName: '',
        supervisorName: 'Phụ trách Sao 1',
        schedule: 'Thứ 6',
        content: '',
        status: 'active',
        schoolYearId: 'sy_2026_2027',
      },
    ],
    competitionCriteria: [],
    competitionScores: [
      {
        id: 'sc1',
        classId: 'c4',
        className: '4A',
        grade: 4,
        weekNumber: 1,
        month: 9,
        semester: 1,
        date: '2026-09-12',
        baseScore: 100,
        bonusScore: 15,
        deductionScore: 2,
        totalScore: 113,
        note: '',
        status: 'approved',
        recordedBy: 'u1',
        recorderName: 'Sao đỏ 1',
        schoolYearId: 'sy_2026_2027',
      },
      {
        id: 'sc2',
        classId: 'c5',
        className: '5A',
        grade: 5,
        weekNumber: 1,
        month: 9,
        semester: 1,
        date: '2026-09-12',
        baseScore: 100,
        bonusScore: 20,
        deductionScore: 0,
        totalScore: 120,
        note: '',
        status: 'submitted',
        recordedBy: 'u1',
        recorderName: 'Sao đỏ 1',
        schoolYearId: 'sy_2026_2027',
      },
    ],
    dutySchedules: [],
    workPlans: [
      {
        id: 'wp1',
        planType: 'program_target',
        title: '100% chi đội sinh hoạt đúng chủ điểm',
        periodLabel: 'Năm học',
        assignee: 'TPT',
        dueDate: '2027-05-20',
        progress: 80,
        status: 'in_progress',
        content: '',
        evidenceNote: '',
        schoolYearId: 'sy_2026_2027',
      },
    ],
    activities: [
      {
        id: 'a1',
        activityType: 'event',
        title: 'Lễ Khai giảng năm học 2026 – 2027',
        date: '2026-09-05',
        month: 9,
        location: 'Sân trường',
        participants: 'Toàn Liên đội',
        organizer: 'TPT',
        status: 'completed',
        summary: '',
        script: '',
        schoolYearId: 'sy_2026_2027',
      },
      {
        id: 'a2',
        activityType: 'event',
        title: 'Vui Tết Trung thu',
        date: '2026-09-25',
        month: 9,
        location: 'Sân trường',
        participants: 'Toàn Liên đội',
        organizer: 'TPT',
        status: 'upcoming',
        summary: '',
        script: '',
        schoolYearId: 'sy_2026_2027',
      },
    ],
    achievements: [
      {
        id: 'ach1',
        recordType: 'good_deed',
        recipientName: 'Học sinh B',
        className: '4A',
        title: 'Nhặt được của rơi trả người đánh mất',
        description: '',
        date: '2026-09-10',
        decisionNumber: '',
        awardLevel: 'Liên đội',
        verifiedBy: 'GVCN',
        approvedForDisplay: true,
        schoolYearId: 'sy_2026_2027',
      },
    ],
    documents: [
      {
        id: 'd1',
        docType: 'official_doc',
        code: '01/KH-LĐ',
        title: 'Kế hoạch năm học',
        category: 'Kế hoạch',
        issuedBy: 'Liên đội',
        date: '2026-09-01',
        fileFormat: 'PDF',
        albumName: '',
        imageUrl: '',
        content: '',
        schoolYearId: 'sy_2026_2027',
      },
    ],
    reports: [],
    notifications: [],
    auditLogs: [],
  };
}

test('computeDashboardStats accurately aggregates all 12 KPIs from database', () => {
  const state = createFixtureState();
  const stats = computeDashboardStats(state, { schoolYearId: 'sy_2026_2027' });
  assert.equal(stats.totalStudents, 3);
  assert.equal(stats.totalClasses, 3);
  assert.equal(stats.totalTeamMembers, 1);
  assert.equal(stats.totalYoungPioneers, 1);
  assert.equal(stats.totalUnclassified, 1);
  assert.equal(stats.totalBranches, 2);
  assert.equal(stats.totalYoungPioneerClasses, 1);
  assert.equal(stats.totalStarGroups, 1);
  assert.equal(stats.completedActivities, 1);
  assert.equal(stats.upcomingActivities, 1);
  assert.equal(stats.honoredStudents, 1);
  assert.equal(stats.totalDocuments, 1);
});

test('computeClassRankings respects approved-only flag and orders descending by score', () => {
  const state = createFixtureState();
  const allRanks = computeClassRankings(
    state.classes,
    state.competitionScores,
    { schoolYearId: 'sy_2026_2027' },
    false
  );
  assert.equal(allRanks[0].className, '5A');
  assert.equal(allRanks[0].totalScore, 120);

  const approvedRanks = computeClassRankings(
    state.classes,
    state.competitionScores,
    { schoolYearId: 'sy_2026_2027' },
    true
  );
  assert.equal(approvedRanks[0].className, '4A');
  assert.equal(approvedRanks[0].totalScore, 113);
});

test('RBAC policy strictly isolates student PII and score approval', () => {
  assert.equal(hasPermission('sao_do', 'view_students'), false);
  assert.equal(hasPermission('sao_do', 'record_scores'), true);
  assert.equal(hasPermission('sao_do', 'approve_scores'), false);
  assert.equal(hasPermission('gvcn', 'manage_students', { classId: 'c1', assignedClassIds: ['c1'] }), true);
  assert.equal(hasPermission('gvcn', 'manage_students', { classId: 'c4', assignedClassIds: ['c1'] }), false);
  assert.equal(hasPermission('tpt', 'approve_scores'), true);
  assert.equal(hasPermission('bgh', 'approve_scores'), true);
});

test('validateImportRows catches missing fields, unknown classes, and duplicates', () => {
  const validated = validateImportRows(
    [
      { MaHS: 'HS001', HoTen: 'Trùng mã', Lop: '1A', GioiTinh: 'Nam' },
      { MaHS: 'HS099', HoTen: 'Học sinh mới', Lop: '9Z', GioiTinh: 'Nam' },
      { MaHS: 'HS100', HoTen: 'Học sinh hợp lệ', Lop: '4A', GioiTinh: 'Nữ' },
    ],
    'students',
    ['1A', '4A', '5A'],
    ['HS001']
  );
  assert.equal(validated[0].valid, false);
  assert.equal(validated[0].isDuplicate, true);
  assert.equal(validated[1].valid, false);
  assert.equal(validated[2].valid, true);
});

test('generateFactualReportText uses verified database numbers without hallucination', () => {
  const state = createFixtureState();
  const text = generateFactualReportText('Báo cáo tuần 1', 'Tuần 1', state, 'sy_2026_2027');
  assert.ok(text.includes('Tổng số học sinh: 3 học sinh'));
  assert.ok(text.includes('Tổng số đội viên: 1 đội viên'));
  assert.ok(text.includes('Lớp 4A'));
  assert.ok(!text.includes('1.411'));
});

test('computeGradeChartData keeps explicit memberStatus independent of grade', () => {
  const state = createFixtureState();
  const data = computeGradeChartData(state.classes, state.students, 'sy_2026_2027');
  const grade5 = data.find((d) => d.grade === 5)!;
  assert.equal(grade5.total, 1);
  assert.equal(grade5.doiVien, 0); // Grade 5 student with chua_xac_dinh is NOT auto-counted as doi_vien
});
