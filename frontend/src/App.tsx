import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { PasswordChangeModal } from './components/PasswordChangeModal';
import { DashboardPage } from './pages/DashboardPage';
import { GenerateListPage } from './pages/GenerateListPage';
import { GeneratedListResultPage } from './pages/GeneratedListResultPage';
import { SavedListsPage } from './pages/SavedListsPage';
import { ListDetailPage } from './pages/ListDetailPage';
import { CollegeDatabasePage } from './pages/CollegeDatabasePage';
import { UploadDatasetPage } from './pages/UploadDatasetPage';
import { PublishedListsPage } from './pages/PublishedListsPage';
import { ManageOperatorsPage } from './pages/ManageOperatorsPage';
import { SettingsPage } from './pages/SettingsPage';
import { GenerateListResponse } from './types';

export const AppContent: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Dynamic Page parameters
  const [generatedData, setGeneratedData] = useState<GenerateListResponse | null>(null);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Initializing CAP Mate portal...</p>
        </div>
      </div>
    );
  }

  // Section 4 Requirement: The first page users see must be the administrator login page.
  // Do not display the dashboard or any other internal page before successful authentication.
  if (!user) {
    return <LoginPage />;
  }

  // Navigation handlers
  const handleNavigate = (tab: string, param?: any) => {
    if (tab === 'list-detail' && param) {
      setSelectedListId(param);
      setCurrentTab('list-detail');
    } else {
      setCurrentTab(tab);
    }
  };

  const handleGenerated = (data: GenerateListResponse) => {
    setGeneratedData(data);
    setCurrentTab('generated-result');
  };

  const handleViewSavedList = (listId: string) => {
    setSelectedListId(listId);
    setCurrentTab('list-detail');
  };

  const pageTitles: Record<string, string> = {
    dashboard: 'Dashboard Overview',
    generate: 'Generate College Option List',
    'generated-result': 'Generated College Recommendations',
    'saved-lists': 'Saved College Lists',
    'list-detail': 'College List Details',
    database: 'Maharashtra College Database',
    upload: 'Upload College Dataset',
    published: 'Published Admissions Lists',
    operators: 'Operator Accounts Management',
    settings: 'Global Portal Settings',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Responsive Collapsible Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="lg:pl-72 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <Navbar
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onOpenPasswordModal={() => setShowPasswordModal(true)}
          currentPageTitle={pageTitles[currentTab] || 'CAP Mate'}
        />

        {/* Page Content Container */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {currentTab === 'dashboard' && (
            <DashboardPage onNavigate={handleNavigate} />
          )}

          {currentTab === 'generate' && (
            <GenerateListPage onGenerated={handleGenerated} />
          )}

          {currentTab === 'generated-result' && generatedData && (
            <GeneratedListResultPage
              initialData={generatedData}
              onBack={() => setCurrentTab('generate')}
              onViewSavedList={handleViewSavedList}
            />
          )}

          {currentTab === 'saved-lists' && (
            <SavedListsPage
              onViewList={handleViewSavedList}
              onNavigateGenerate={() => setCurrentTab('generate')}
            />
          )}

          {currentTab === 'list-detail' && selectedListId && (
            <ListDetailPage
              listId={selectedListId}
              onBack={() => setCurrentTab('saved-lists')}
            />
          )}

          {currentTab === 'database' && (
            <CollegeDatabasePage />
          )}

          {currentTab === 'upload' && (
            <UploadDatasetPage />
          )}

          {currentTab === 'published' && (
            <PublishedListsPage onViewList={handleViewSavedList} />
          )}

          {currentTab === 'operators' && (
            <ManageOperatorsPage />
          )}

          {currentTab === 'settings' && (
            <SettingsPage />
          )}
        </main>

        {/* Footer */}
        <footer className="py-4 px-6 border-t border-slate-200/60 bg-white text-center text-xs text-slate-400">
          <p>
            <strong>CAP Mate</strong> — Your Smart Companion for CAP Admissions • Maharashtra State MHT CET Counseling Management Portal
          </p>
        </footer>
      </div>

      {/* Password Change Modal */}
      <PasswordChangeModal
        isOpen={showPasswordModal || user.must_change_password}
        onClose={() => setShowPasswordModal(false)}
        mandatory={user.must_change_password}
      />
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
