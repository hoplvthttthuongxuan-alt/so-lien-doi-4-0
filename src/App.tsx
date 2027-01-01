import React from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/Layout';
import { SetupWizardModal, WelcomeScreen } from './components/WelcomeAndSetup';
import { DashboardView } from './components/DashboardView';
import {
  CampusesView,
  ClassesView,
  TeamProfileView,
  TeamStructureModuleView,
  TptNotebookView,
} from './components/modules/OrganizationViews';
import { StudentManagementView } from './components/modules/StudentViews';
import {
  CompetitionRankingsView,
  CompetitionScoringView,
  RedStarLogView,
} from './components/modules/CompetitionViews';
import {
  ActivitiesModuleView,
  DocumentsAndGalleryView,
  GoodDeedsAndAwardsView,
  TeamProgramView,
} from './components/modules/ActivityAndDocsViews';
import {
  AiAssistantView,
  AutoReportsView,
  ExcelToolsView,
  SchoolYearsView,
  SettingsAndBackupView,
  UsersAndRbacView,
} from './components/modules/ReportsAndAiViews';

const AppRouterContent: React.FC = () => {
  const { mode, authReady, loadingData, activeRoute } = useApp();

  if (!authReady || loadingData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F7FB] dark:bg-slate-950 gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="w-8 h-8 animate-spin text-[#123B80]" />
        <p className="text-sm font-semibold">Đang tải dữ liệu Sổ Liên Đội 4.0...</p>
      </div>
    );
  }

  if (mode === 'unauthenticated') {
    return <WelcomeScreen />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardView />;
      case 'tpt-notebook':
        return <TptNotebookView />;
      case 'team-profile':
        return <TeamProfileView />;
      case 'campuses':
        return <CampusesView />;
      case 'classes':
        return <ClassesView />;
      case 'branches':
        return (
          <TeamStructureModuleView
            recordType="chi_doi"
            heading="Quản lý Chi đội & Sổ sinh hoạt Chi đội"
            description="Theo dõi Ban Chỉ huy Chi đội, giáo viên phụ trách, kế hoạch sinh hoạt và số lượng đội viên từng chi đội."
            titleLabel="Tên Chi đội / Kỳ sinh hoạt"
            leaderLabel="Chi đội trưởng"
            deputyLabel="Chi đội phó & Ủy viên"
            supervisorLabel="Phụ trách Chi đội"
          />
        );
      case 'executive-board':
        return (
          <TeamStructureModuleView
            recordType="bch_lien_doi"
            heading="Ban Chỉ huy Liên đội"
            description="Quản lý Liên đội trưởng, Liên đội phó, các ủy viên, nhiệm vụ phân công và lịch giao ban."
            titleLabel="Chức vụ trong Ban Chỉ huy"
            leaderLabel="Họ và tên ủy viên"
            deputyLabel="Mảng công việc phụ trách"
            supervisorLabel="Cán bộ hướng dẫn"
          />
        );
      case 'congress':
        return (
          <TeamStructureModuleView
            recordType="dai_hoi"
            heading="Đại hội Liên đội"
            description="Lưu trữ kế hoạch, chương trình, báo cáo tổng kết, phương hướng, biên bản và nghị quyết Đại hội Liên đội."
            titleLabel="Tên kỳ Đại hội / Hồ sơ Đại hội"
            leaderLabel="Đoàn Chủ tịch"
            deputyLabel="Thư ký Đại hội"
            supervisorLabel="Đại biểu tham dự"
          />
        );
      case 'students':
        return <StudentManagementView filterPreset="all" />;
      case 'members':
        return <StudentManagementView filterPreset="doi_vien" />;
      case 'admissions':
        return <StudentManagementView filterPreset="admissions" />;
      case 'children':
        return <StudentManagementView filterPreset="nhi_dong" />;
      case 'star-groups':
        return (
          <TeamStructureModuleView
            recordType="sao_nhi_dong"
            heading="Quản lý Sao Nhi đồng"
            description="Theo dõi tên Sao, Trưởng Sao, Phụ trách Sao, chủ điểm sinh hoạt và kết quả rèn luyện nhi đồng."
            titleLabel="Tên Sao nhi đồng"
            leaderLabel="Trưởng Sao"
            deputyLabel="Số lượng / Thành viên Sao"
            supervisorLabel="Phụ trách Sao"
          />
        );
      case 'scoring':
        return <CompetitionScoringView />;
      case 'red-star-log':
        return <RedStarLogView />;
      case 'rankings':
        return <CompetitionRankingsView />;
      case 'team-program':
        return <TeamProgramView />;
      case 'movements':
        return (
          <ActivitiesModuleView
            mode="movement"
            heading="Phong trào Thiếu nhi"
            subtitle="Quản lý 12 phong trào trọng tâm (5 điều Bác Hồ dạy, Nghìn việc tốt, Kế hoạch nhỏ, Đôi bạn cùng tiến...) và tự tạo phong trào mới."
          />
        );
      case 'member-training':
        return (
          <ActivitiesModuleView
            mode="training"
            heading="Chương trình Rèn luyện Đội viên"
            subtitle="Quản lý các chuyên hiệu, nội dung rèn luyện đội viên, tiêu chí công nhận và đánh giá tiến độ."
          />
        );
      case 'good-deeds':
        return <GoodDeedsAndAwardsView mode="good_deed" />;
      case 'calendar':
        return (
          <ActivitiesModuleView
            mode="calendar"
            heading="Lịch hoạt động Liên đội"
            subtitle="Theo dõi toàn bộ sự kiện, phong trào, lễ chào cờ và nhắc việc công tác Đội trong năm học."
          />
        );
      case 'events':
        return (
          <ActivitiesModuleView
            mode="event"
            heading="Quản lý Sự kiện & Hoạt động trải nghiệm"
            subtitle="Khai giảng, Trung thu, Đại hội, 20/11, 22/12, 26/3, 15/5, Ngày hội Thiếu nhi vui khỏe và các hội thi."
          />
        );
      case 'flag-salute':
        return (
          <ActivitiesModuleView
            mode="flag_salute"
            heading="Sinh hoạt dưới cờ hằng tuần"
            subtitle="Chủ điểm tuần, kịch bản MC, đánh giá thi đua tuần qua, tuyên dương và triển khai nhiệm vụ tuần mới."
          />
        );
      case 'archive':
        return (
          <DocumentsAndGalleryView
            docType="archive"
            heading="Kho hồ sơ Liên đội"
            subtitle="Quản lý toàn bộ hồ sơ công tác Đội theo năm học, loại tài liệu, chủ đề kèm Thùng rác an toàn."
          />
        );
      case 'minutes':
        return (
          <DocumentsAndGalleryView
            docType="minutes"
            heading="Sổ Nghị quyết và Biên bản"
            subtitle="Biên bản họp Ban Chỉ huy Liên đội, biên bản sinh hoạt, nghị quyết và phân công nhiệm vụ."
          />
        );
      case 'official-docs':
        return (
          <DocumentsAndGalleryView
            docType="official_doc"
            heading="Hệ thống Văn bản chỉ đạo"
            subtitle="Tra cứu nhanh văn bản chỉ đạo, công văn, kế hoạch, hướng dẫn, quyết định theo số hiệu và cơ quan ban hành."
          />
        );
      case 'photo-gallery':
        return (
          <DocumentsAndGalleryView
            docType="photo_evidence"
            heading="Thư viện Ảnh và Minh chứng hoạt động"
            subtitle="Lưu trữ hình ảnh theo album sự kiện, chú thích và gắn trực tiếp làm minh chứng báo cáo, trình chiếu chào cờ."
          />
        );
      case 'reports':
        return <AutoReportsView />;
      case 'awards':
        return <GoodDeedsAndAwardsView mode="awards" />;
      case 'ai-assistant':
        return <AiAssistantView />;
      case 'excel-tools':
        return <ExcelToolsView />;
      case 'school-years':
        return <SchoolYearsView />;
      case 'users-rbac':
        return <UsersAndRbacView />;
      case 'settings':
        return <SettingsAndBackupView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <AppLayout>
      {renderPage()}
      <SetupWizardModal />
    </AppLayout>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouterContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
