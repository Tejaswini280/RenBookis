import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LoginForm } from './components/auth/LoginForm';
import { Layout } from './components/layout/Layout';
import { RegisterForm } from './components/auth/RegisterForm';
import { useRBAC, type RBACAction } from './hooks/useRBAC';
import { AsyncErrorBoundary } from './components/ErrorBoundary';
import { NotificationProvider } from './components/ui/NotificationSystem';
import { ThemeProvider } from './components/ui/ThemeProvider';
import { HelmetProvider } from 'react-helmet-async';
import { LoadingSpinner } from './components/ui/LoadingStates';
import { registerServiceWorker } from './utils/serviceWorker';
import { PerformanceMonitor } from './utils/performance';
import { Benefits } from './pages/Benefits';

// Lazy load all pages for better performance
const Dashboard = React.lazy(() =>
  import('./pages/Dashboard').then(module => ({ default: module.Dashboard }))
    .catch(error => {
      console.error('Failed to load Dashboard:', error);
      return { default: () => <div>Dashboard failed to load. Please refresh the page.</div> };
    })
);
const Expenses = React.lazy(() => import('./pages/Expenses').then(module => ({ default: module.Expenses })));
const Employees = React.lazy(() => import('./pages/Employees').then(module => ({ default: module.Employees })));
const Projects = React.lazy(() => import('./pages/Projects').then(module => ({ default: module.Projects })));
const TimeTracking = React.lazy(() => import('./pages/TimeTracking').then(module => ({ default: module.TimeTracking })));
const Reports = React.lazy(() => import('./pages/Reports').then(module => ({ default: module.Reports })));
const Billing = React.lazy(() => import('./pages/Billing').then(module => ({ default: module.Billing })));
const Settings = React.lazy(() => import('./pages/Settings').then(module => ({ default: module.Settings })));
const RecurringExpenses = React.lazy(() => import('./pages/RecurringExpenses').then(module => ({ default: module.RecurringExpenses })));
const Documents = React.lazy(() => import('./pages/Documents').then(module => ({ default: module.Documents })));
const Integrations = React.lazy(() => import('./pages/Integrations'));
const Compliance = React.lazy(() => import('./pages/Compliance'));
const IntegrationMappingsPage = React.lazy(() => import('./pages/IntegrationMappings'));
const BankFeeds = React.lazy(() => import('./pages/BankFeeds').then(module => ({ default: module.BankFeeds })));
const AccountingSync = React.lazy(() => import('./pages/AccountingSync').then(module => ({ default: module.AccountingSync })));
const Vendors = React.lazy(() => import('./pages/Vendors').then(module => ({ default: module.Vendors })));
const Bills = React.lazy(() => import('./pages/Bills').then(module => ({ default: module.Bills })));
const SuperAdmin = React.lazy(() => import('./pages/SuperAdmin').then(module => ({ default: module.SuperAdmin })));
const Notifications = React.lazy(() => import('./pages/Notifications'));
const MultiCompany = React.lazy(() => import('./pages/MultiCompany'));
const RBACManagement = React.lazy(() => import('./pages/RBACManagement').then(module => ({ default: module.RBACManagement })));
const MarketingHome = React.lazy(() => import('./pages/MarketingHome').then(module => ({ default: module.MarketingHome })));
const MarketingAbout = React.lazy(() => import('./pages/MarketingAbout').then(module => ({ default: module.MarketingAbout })));
const MarketingFeatures = React.lazy(() => import('./pages/MarketingFeatures').then(module => ({ default: module.MarketingFeatures })));
const MarketingPricing = React.lazy(() => import('./pages/MarketingPricing').then(module => ({ default: module.MarketingPricing })));
const MarketingContact = React.lazy(() => import('./pages/MarketingContact').then(module => ({ default: module.MarketingContact })));
const SuperAdminPricing = React.lazy(() => import('./pages/SuperAdminPricing').then(module => ({ default: module.SuperAdminPricing })));
const Bank = React.lazy(() => import('./pages/Bank').then(module => ({ default: module.Bank })));
const Companies = React.lazy(() => import('./pages/Companies').then(module => ({ default: module.Companies })));
const BankIntegration = React.lazy(() => import('./pages/BankIntegration'));
const AdvancedAnalytics = React.lazy(() => import('./pages/AdvancedAnalytics'));
const Anomalies = React.lazy(() => import('./pages/Anomalies'));
const WorkTracking = React.lazy(() => import('./pages/WorkTracking').then(module => ({ default: module.WorkTracking })));
const Payroll = React.lazy(() => import('./pages/Payroll').then(module => ({ default: module.Payroll })));
const Finance = React.lazy(() => import('./pages/Finance').then(module => ({ default: module.Finance })));
const People = React.lazy(() => import('./pages/People').then(module => ({ default: module.People })));
const Resources = React.lazy(() => import('./pages/Resources').then(module => ({ default: module.Resources })));
const AnalyticsDashboard = React.lazy(() => import('./components/AnalyticsDashboard').then(module => ({ default: module.default })));
const ProjectTime = React.lazy(() => import('./pages/ProjectTime').then(module => ({ default: module.ProjectTime })));
const ProjectDocs = React.lazy(() => import('./pages/ProjectDocs').then(module => ({ default: module.ProjectDocs })));
const ProjectAnalytics = React.lazy(() => import('./pages/ProjectAnalytics').then(module => ({ default: module.ProjectAnalytics })));
const Security = React.lazy(() => import('./pages/Security').then(module => ({ default: module.Security })));
const Leave = React.lazy(() => import('./pages/Leave').then(module => ({ default: module.Leave })));

// Loading fallback component
const PageLoadingFallback: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <LoadingSpinner size="lg" className="mx-auto mb-4" />
      <p className="text-sm text-gray-500 dark:text-gray-400">Loading page...</p>
    </div>
  </div>
);

const ProtectedRoute: React.FC<{ element: React.ReactElement; required?: RBACAction | RBACAction[]; pageKey?: string }> = ({ element, required, pageKey }) => {
  const { user } = useAuth();
  const { canAction, canPage } = useRBAC();

  if (!user) return <Navigate to={"/login"} replace />;

  // SuperAdmin has access to all pages and actions
  if (user.isSuperAdmin) {
    return element;
  }

  if (pageKey && !canPage(pageKey)) {
    return <div className="p-8 text-center text-red-600">You do not have permission to view this page.</div>;
  }

  if (!required) return element;

  const requiredList = Array.isArray(required) ? required : [required];
  const authorized = requiredList.every(action => canAction(action));
  if (!authorized) {
    return <div className="p-8 text-center text-red-600">You do not have permission to view this page.</div>;
  }
  return element;
};

// Loading component for authentication check
const AuthLoadingFallback: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-slate-900">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-sm text-gray-600 dark:text-gray-400">Checking authentication...</p>
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const { isLoading, user } = useAuth();

  // Initialize performance monitoring and service worker
  useEffect(() => {
    // Start performance monitoring
    PerformanceMonitor.getInstance().trackWebVitals();

    // Register service worker for caching and offline support
    registerServiceWorker({
      onUpdate: () => {
        console.log('🚀 App update available!');
        // Show update notification to user
        if (window.confirm('A new version is available. Reload to get the latest features?')) {
          window.location.reload();
        }
      },
      onSuccess: () => {
        console.log('💾 App ready for offline use');
      },
      onError: (error) => {
        console.warn('⚠️ Service worker registration failed:', error);
      }
    });
  }, []);

  // Show loading screen while checking authentication
  if (isLoading) {
    return <AuthLoadingFallback />;
  }

  return (
    <BrowserRouter>
                  <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
                    <AsyncErrorBoundary fallback={
                      <div className="flex items-center justify-center min-h-screen">
                        <div className="text-center">
                          <div className="text-6xl mb-4">⚠️</div>
                          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                            Something went wrong
                          </h2>
                          <p className="text-gray-600 dark:text-gray-400 mb-4">
                            We encountered an unexpected error. Please try refreshing the page.
                          </p>
                          <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            Refresh Page
                          </button>
                        </div>
                      </div>
                    }>
                      <Routes>
                      {/* Marketing Routes (Public) */}
                      <Route path="/" element={<Suspense fallback={<PageLoadingFallback />}><MarketingHome /></Suspense>} />
                      <Route path="/about" element={<Suspense fallback={<PageLoadingFallback />}><MarketingAbout /></Suspense>} />
                      <Route path="/features" element={<Suspense fallback={<PageLoadingFallback />}><MarketingFeatures /></Suspense>} />
                      <Route path="/pricing" element={<Suspense fallback={<PageLoadingFallback />}><MarketingPricing /></Suspense>} />
                      <Route path="/contact" element={<Suspense fallback={<PageLoadingFallback />}><MarketingContact /></Suspense>} />
                      <Route path="/login" element={<LoginForm />} />
                      <Route path="/register" element={<RegisterForm />} />

                      {/* App Routes (Protected) */}
                      <Route path="/app" element={
                        !user ? (
                          <Navigate to="/login" replace />
                        ) : (
                          <Layout />
                        )
                      }>
                        <Route index element={<Navigate to="/app/dashboard" replace />} />
                        <Route path="dashboard" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Dashboard /></Suspense>} pageKey="dashboard" />} />
                        <Route path="expenses" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Expenses /></Suspense>} pageKey="expenses" />} />
                        <Route path="employees" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Employees /></Suspense>} pageKey="employees" required={["leave:approve"]} />} />
                        <Route path="projects" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Projects /></Suspense>} pageKey="projects" required={["expense:approve"]} />} />
                        <Route path="resources" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Resources /></Suspense>} pageKey="resources" />} />
                        <Route path="project-time" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><ProjectTime /></Suspense>} pageKey="project-time" />} />
                        <Route path="project-docs" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><ProjectDocs /></Suspense>} pageKey="project-docs" />} />
                        <Route path="project-analytics" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><ProjectAnalytics /></Suspense>} pageKey="project-analytics" />} />
                        <Route path="time-tracking" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><TimeTracking /></Suspense>} pageKey="time-tracking" />} />
                        <Route path="reports" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Reports /></Suspense>} pageKey="reports" required={["expense:approve"]} />} />
                        <Route path="billing" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Billing /></Suspense>} pageKey="billing" />} />
                        <Route path="vendors" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Vendors /></Suspense>} pageKey="vendors" />} />
                        <Route path="bills" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Bills /></Suspense>} pageKey="bills" />} />
                        <Route path="superadmin" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><SuperAdmin /></Suspense>} pageKey="superadmin" />} />
                        <Route path="superadmin/pricing" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><SuperAdminPricing /></Suspense>} pageKey="superadmin" />} />
                        <Route path="notifications" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Notifications /></Suspense>} pageKey="notifications" />} />
                        <Route path="multi-company" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><MultiCompany /></Suspense>} pageKey="multi-company" />} />
                        <Route path="bank" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Bank /></Suspense>} pageKey="bank" />} />
                        <Route path="companies" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Companies /></Suspense>} pageKey="companies" />} />
                        <Route path="bank-feeds" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><BankFeeds /></Suspense>} pageKey="bank-feeds" />} />
                        <Route path="bank-integration" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><BankIntegration /></Suspense>} pageKey="bank-integration" />} />
                        <Route path="advanced-analytics" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><AdvancedAnalytics /></Suspense>} pageKey="advanced-analytics" required={["expense:approve"]} />} />
                        <Route path="analytics-dashboard" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><AnalyticsDashboard /></Suspense>} pageKey="analytics-dashboard" required={["employees:view"]} />} />
                        <Route path="anomalies" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Anomalies /></Suspense>} pageKey="anomalies" required={["expense:approve"]} />} />
                        <Route path="work-tracking" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><WorkTracking /></Suspense>} pageKey="work-tracking" required={["session:read"]} />} />
                        <Route path="payroll" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Payroll /></Suspense>} pageKey="payroll" required={["payroll:read"]} />} />
                        <Route path="benefits" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Benefits /></Suspense>} pageKey="benefits" required={["employees:view"]} />} />
                        <Route path="finance" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Finance /></Suspense>} pageKey="finance" />} />
                        <Route path="people" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><People /></Suspense>} pageKey="people" />} />
                        <Route path="leave" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Leave /></Suspense>} pageKey="employees" required={["leave:approve"]} />} />
                        <Route path="integrations" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Integrations /></Suspense>} pageKey="integrations" />} />
                        <Route path="compliance" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Compliance /></Suspense>} pageKey="compliance" />} />
                        <Route path="integration-mappings" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><IntegrationMappingsPage /></Suspense>} pageKey="integration-mappings" />} />
                        <Route path="accounting-sync" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><AccountingSync /></Suspense>} pageKey="accounting-sync" />} />
                        <Route path="security" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Security /></Suspense>} pageKey="security" />} />
                        <Route path="recurring" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><RecurringExpenses /></Suspense>} pageKey="recurring" required={["expense:approve"]} />} />
                        <Route path="documents" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Documents /></Suspense>} pageKey="documents" required={["expense:approve","invoice:updateStatus"]} />} />
                        <Route path="settings" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><Settings /></Suspense>} pageKey="settings" required={"settings:update"} />} />
                        <Route path="rbac" element={<ProtectedRoute element={<Suspense fallback={<PageLoadingFallback />}><RBACManagement /></Suspense>} pageKey="rbac" required={["rbac:manage"]} />} />
                      </Route>
                      </Routes>
                    </AsyncErrorBoundary>
                  </div>
                </BrowserRouter>
  );
};

const App: React.FC = () => {
  return (
    <HelmetProvider>
        <AsyncErrorBoundary>
          <ThemeProvider>
            <NotificationProvider>
              <AuthProvider>
                <AppContent />
              </AuthProvider>
            </NotificationProvider>
          </ThemeProvider>
        </AsyncErrorBoundary>
      </HelmetProvider>
  );
};  

export default App;