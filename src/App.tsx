import React from 'react';
import { matchPath, useLocationState } from './lib/router';
import { AppProvider } from './components/AppContext';
import { ErrorBoundary, SiteFooter, SiteHeader } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { PricingPage } from './pages/PricingPage';
import {
  AboutPage,
  ContactPage,
  DocsPage,
  FaqPage,
  FeaturesPage,
  GitHubIntegrationPage,
  HelpPage,
  HowItWorksPage,
  IntegrationsPage,
  NotFoundPage,
  PrivacyPage,
  ProductPage,
  SecurityPage,
  TermsPage,
} from './pages/PublicPages';
import { AuthPage, RecoverAccessPage, VerifyEmailPage } from './pages/AuthPages';
import { DemoPage } from './pages/DemoPage';
import {
  CompareReviewsPage,
  ImportReviewPage,
  NewProjectPage,
  NewReviewPage,
  ProjectDetailPage,
  ProjectsPage,
  ReviewPage,
  WelcomePage,
} from './pages/WorkspacePages';
import {
  AccountSettingsPage,
  BillingSettingsPage,
  GitHubSettingsPage,
  IntegrationsSettingsPage,
  McpSettingsPage,
  MembersSettingsPage,
  NotificationsSettingsPage,
  SecuritySettingsPage,
} from './pages/SettingsPages';

function RouterOutlet() {
  const { pathname, search } = useLocationState();

  const renderRoute = () => {
    const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

    // Public routes
    if (clean === '/') return <HomePage />;
    if (clean === '/product') return <ProductPage />;
    if (clean === '/features') return <FeaturesPage />;
    if (clean === '/how-it-works') return <HowItWorksPage />;
    if (clean === '/integrations') return <IntegrationsPage />;
    if (clean === '/integrations/github') return <GitHubIntegrationPage />;
    if (clean === '/demo') return <DemoPage />;
    if (clean === '/pricing') return <PricingPage />;
    if (clean === '/about') return <AboutPage />;
    if (clean === '/faq') return <FaqPage />;
    if (clean === '/contact') return <ContactPage />;
    if (clean === '/help') return <HelpPage />;
    if (clean === '/docs') return <DocsPage />;
    if (clean === '/security') return <SecurityPage />;
    if (clean === '/privacy') return <PrivacyPage />;
    if (clean === '/terms') return <TermsPage />;

    // Auth routes
    if (clean === '/auth') return <AuthPage search={search} />;
    if (clean === '/auth/verify') return <VerifyEmailPage />;
    if (clean === '/auth/recover') return <RecoverAccessPage />;

    // Authenticated workspace routes
    if (clean === '/welcome') return <WelcomePage />;
    if (clean === '/projects') return <ProjectsPage />;
    if (clean === '/projects/new') return <NewProjectPage />;

    let m = matchPath('/projects/:id/import', clean);
    if (m) return <ImportReviewPage projectId={m.id} />;

    m = matchPath('/projects/:id/reviews/new', clean);
    if (m) return <NewReviewPage projectId={m.id} />;

    m = matchPath('/projects/:id', clean);
    if (m) return <ProjectDetailPage projectId={m.id} />;

    m = matchPath('/reviews/:id/checks/:key', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="checks" initialCheckKey={m.key} />;

    m = matchPath('/reviews/:id/guide', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="guide" />;

    m = matchPath('/reviews/:id/runs', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="runs" />;

    m = matchPath('/reviews/:id/history', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="history" />;

    m = matchPath('/reviews/:id/report', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="report" />;

    m = matchPath('/reviews/:id/explain', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="ai" />;

    m = matchPath('/reviews/:id/consistency', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="ai" />;

    m = matchPath('/reviews/:id/compare', clean);
    if (m) return <CompareReviewsPage reviewId={m.id} />;

    m = matchPath('/reviews/:id', clean);
    if (m) return <ReviewPage reviewId={m.id} initialTab="overview" />;

    // Settings routes
    if (clean === '/settings/account') return <AccountSettingsPage />;
    if (clean === '/settings/billing') return <BillingSettingsPage />;
    if (clean === '/settings/members') return <MembersSettingsPage />;
    if (clean === '/settings/integrations') return <IntegrationsSettingsPage />;
    if (clean === '/settings/github') return <GitHubSettingsPage />;
    if (clean === '/settings/mcp') return <McpSettingsPage />;
    if (clean === '/settings/notifications') return <NotificationsSettingsPage />;
    if (clean === '/settings/security') return <SecuritySettingsPage />;

    return <NotFoundPage path={clean} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] dark:bg-[#0B0C1C] text-[#101128] dark:text-[#FAF9F5]">
      <SiteHeader currentPath={pathname} />
      <main className="flex-1">{renderRoute()}</main>
      <SiteFooter />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouterOutlet />
      </AppProvider>
    </ErrorBoundary>
  );
}
