import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./hooks/useAuth";
import { RequireRole } from "./components/RequireRole";

import { PublicLayout } from "./layouts/PublicLayout";
import HomePage from "./pages/public/HomePage";
import EventPage from "./pages/public/EventPage";
import RegisterPage from "./pages/public/RegisterPage";
import PaymentPage from "./pages/public/PaymentPage";
import FindStatusPage from "./pages/public/FindStatusPage";
import StatusPage from "./pages/public/StatusPage";
import TicketPage from "./pages/public/TicketPage";

import LoginPage from "./pages/admin/LoginPage";
import { AdminLayout } from "./layouts/AdminLayout";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminPaymentsPage from "./pages/admin/AdminPaymentsPage";
import AdminRegistrationsPage from "./pages/admin/AdminRegistrationsPage";
import AdminTicketsPage from "./pages/admin/AdminTicketsPage";
import AdminScannerPage from "./pages/admin/AdminScannerPage";
import AdminCheckInsPage from "./pages/admin/AdminCheckInsPage";
import AdminReportsPage from "./pages/admin/AdminReportsPage";

import SuperAdminEventPage from "./pages/superadmin/SuperAdminEventPage";
import SuperAdminPaymentSettingsPage from "./pages/superadmin/SuperAdminPaymentSettingsPage";
import SuperAdminWebsitePage from "./pages/superadmin/SuperAdminWebsitePage";
import SuperAdminAdminsPage from "./pages/superadmin/SuperAdminAdminsPage";
import SuperAdminScannersPage from "./pages/superadmin/SuperAdminScannersPage";
import SuperAdminAuditLogsPage from "./pages/superadmin/SuperAdminAuditLogsPage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public site */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/event" element={<EventPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/payment" element={<PaymentPage />} />
            <Route path="/registration-status" element={<FindStatusPage />} />
            <Route path="/status/:secureToken" element={<StatusPage />} />
          </Route>
          <Route path="/ticket/:ticketId" element={<TicketPage />} />

          {/* Staff login */}
          <Route path="/staff/login" element={<LoginPage />} />

          {/* Admin portal: ADMIN + SUPER_ADMIN */}
          <Route
            path="/admin"
            element={
              <RequireRole roles={["ADMIN", "SUPER_ADMIN"]}>
                <AdminLayout basePath="/admin" title="Admin" />
              </RequireRole>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="registrations" element={<AdminRegistrationsPage />} />
            <Route path="tickets" element={<AdminTicketsPage />} />
            <Route path="checkins" element={<AdminCheckInsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>
          {/* Scanner is full-screen without the sidebar chrome */}
          <Route
            path="/admin/scanner"
            element={
              <RequireRole roles={["ADMIN", "SUPER_ADMIN"]}>
                <AdminScannerPage />
              </RequireRole>
            }
          />

          {/* Super Admin portal: SUPER_ADMIN only */}
          <Route
            path="/super-admin"
            element={
              <RequireRole roles={["SUPER_ADMIN"]}>
                <AdminLayout basePath="/super-admin" title="Super Admin" />
              </RequireRole>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="registrations" element={<AdminRegistrationsPage />} />
            <Route path="tickets" element={<AdminTicketsPage />} />
            <Route path="checkins" element={<AdminCheckInsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="event" element={<SuperAdminEventPage />} />
            <Route path="payment-settings" element={<SuperAdminPaymentSettingsPage />} />
            <Route path="website" element={<SuperAdminWebsitePage />} />
            <Route path="admins" element={<SuperAdminAdminsPage />} />
            <Route path="scanners" element={<SuperAdminScannersPage />} />
            <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
          </Route>
          <Route
            path="/super-admin/scanner"
            element={
              <RequireRole roles={["SUPER_ADMIN"]}>
                <AdminScannerPage />
              </RequireRole>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
