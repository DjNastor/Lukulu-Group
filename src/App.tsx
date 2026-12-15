import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CheckoutNotice } from './components/CheckoutNotice';
import { HelpAssistant } from './components/HelpAssistant';
import { Navbar } from './components/Navbar';
import { EnquiryPage } from './pages/EnquiryPage';
import { HomePage } from './pages/HomePage';
import { NewsPage } from './pages/NewsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RecordLabelPage } from './pages/RecordLabelPage';
import { AcademyPage } from './pages/AcademyPage';
import { AcademyDashboardPage } from './pages/AcademyDashboardPage';
import { StorePage } from './pages/StorePage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentLoginPage } from './pages/StudentLoginPage';
import { AcademyApplicationPage } from './pages/AcademyApplicationPage';

function RouteFocus() {
  const location = useLocation();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (location.hash) {
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
        document.getElementById('main-content')?.focus({ preventScroll: true });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  return null;
}

function ApplicationRoutes() {
  return (
    <div className="min-h-screen bg-bg text-white font-body">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <RouteFocus />
      <Navbar />
      <CheckoutNotice />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/label" element={<RecordLabelPage />} />
          <Route path="/academy" element={<AcademyPage />} />
          <Route path="/academy/dashboard" element={<AcademyDashboardPage />} />
          <Route path="/store" element={<StorePage />} />
          <Route path="/account" element={<StudentDashboardPage />} />
          <Route path="/apply" element={<AcademyApplicationPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/enquire" element={<EnquiryPage />} />
          <Route path="/student/login" element={<StudentLoginPage />} />
          <Route path="/student" element={<StudentDashboardPage />} />
          <Route path="/student/demo" element={<StudentDashboardPage demoMode />} />
          <Route path="/student/billing" element={<StudentDashboardPage billingFocus />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <HelpAssistant />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ApplicationRoutes />
    </BrowserRouter>
  );
}
