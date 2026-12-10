import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { BuilderPage } from './pages/BuilderPage';
import { CompatibilityPage } from './pages/CompatibilityPage';
import { RecommendationPage } from './pages/RecommendationPage';
import { ComparePage } from './pages/ComparePage';
import { PowerCalculatorPage } from './pages/PowerCalculatorPage';
import { FpsCalculatorPage } from './pages/FpsCalculatorPage';
import { ArticleDetailPage, ArticlesListPage } from './pages/ArticlesPage';
import { LoginPage, ProfilePage, RegisterPage } from './pages/AuthAndProfilePages';
import { AdminPage } from './pages/AdminPage';
import { AboutPage, ContactPage, RulesPage } from './pages/StaticPages';
import { EmptyState } from './components/SharedUI';

const RouterView: React.FC = () => {
  const { path, navigate } = useApp();

  if (path === '/' || path === '') return <HomePage />;
  if (path === '/builder') return <BuilderPage />;
  if (path === '/compatibility') return <CompatibilityPage />;
  if (path === '/system-recommendation' || path === '/recommendation') return <RecommendationPage />;
  if (path === '/compare') return <ComparePage />;
  if (path === '/power-calculator') return <PowerCalculatorPage />;
  if (path === '/fps-calculator') return <FpsCalculatorPage />;
  if (path === '/articles') return <ArticlesListPage />;
  if (path.startsWith('/articles/')) {
    const slug = decodeURIComponent(path.slice('/articles/'.length));
    return <ArticleDetailPage slug={slug} />;
  }
  if (path === '/login') return <LoginPage />;
  if (path === '/register') return <RegisterPage />;
  if (path === '/profile') return <ProfilePage />;
  if (path === '/admin') return <AdminPage />;
  if (path === '/about') return <AboutPage />;
  if (path === '/contact') return <ContactPage />;
  if (path === '/rules') return <RulesPage />;

  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <EmptyState
        title="صفحه مورد نظر یافت نشد (۴۰۴)"
        description="نشانی وارد شده در پلتفرم pccreate.ir وجود ندارد."
        actionLabel="بازگشت به صفحه اصلی"
        onAction={() => navigate('/')}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <RouterView />
      </Layout>
    </AppProvider>
  );
}
