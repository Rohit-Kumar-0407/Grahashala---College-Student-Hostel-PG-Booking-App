import { Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from '@/features/home/HomePage.jsx';
import { SearchPage } from '@/features/search/SearchPage.jsx';
import { PropertyDetailPage } from '@/features/property/PropertyDetailPage.jsx';
import { LoginPage } from '@/features/auth/LoginPage.jsx';
import { RegisterPage } from '@/features/auth/RegisterPage.jsx';
import { VerifyEmailPage } from '@/features/auth/VerifyEmailPage.jsx';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage.jsx';
import { ProfilePage } from '@/features/profile/ProfilePage.jsx';
import { StudentVerificationPage } from '@/features/profile/StudentVerificationPage.jsx';
import { OwnerPropertiesPage } from '@/features/owner/OwnerPropertiesPage.jsx';
import { OwnerPropertyWizardPage } from '@/features/owner/OwnerPropertyWizardPage.jsx';
import { OwnerBookingsPage } from '@/features/owner/OwnerBookingsPage.jsx';
import { BookingDetailPage } from '@/features/booking/BookingDetailPage.jsx';
import { StudentBookingsPage } from '@/features/booking/StudentBookingsPage.jsx';
import { NotificationsPage } from '@/features/notifications/NotificationsPage.jsx';
import { AdminAttentionPage } from '@/features/admin/AdminAttentionPage.jsx';
import { RequireAuth, RequireRole } from '@/features/auth/guards.jsx';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/properties/:id" element={<PropertyDetailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route element={<RequireAuth />}>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/bookings/:id" element={<BookingDetailPage />} />
        <Route element={<RequireRole roles={['student']} />}>
          <Route path="/student/verification" element={<StudentVerificationPage />} />
          <Route path="/student/bookings" element={<StudentBookingsPage />} />
        </Route>
        <Route element={<RequireRole roles={['owner']} />}>
          <Route path="/owner" element={<OwnerPropertiesPage />} />
          <Route path="/owner/properties/new" element={<OwnerPropertyWizardPage />} />
          <Route path="/owner/bookings" element={<OwnerBookingsPage />} />
        </Route>
        <Route element={<RequireRole roles={['admin']} />}>
          <Route path="/admin" element={<AdminAttentionPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

