import { Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from '@/features/home/HomePage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { VerifyEmailPage } from '@/features/auth/VerifyEmailPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { StudentVerificationPage } from '@/features/profile/StudentVerificationPage';
import { OwnerPropertiesPage } from '@/features/owner/OwnerPropertiesPage';
import { OwnerPropertyWizardPage } from '@/features/owner/OwnerPropertyWizardPage';
import { RequireAuth, RequireRole } from '@/features/auth/guards';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route element={<RequireAuth />}>
        <Route path="/profile" element={<ProfilePage />} />
        <Route element={<RequireRole roles={['student']} />}>
          <Route path="/student/verification" element={<StudentVerificationPage />} />
        </Route>
        <Route element={<RequireRole roles={['owner']} />}>
          <Route path="/owner" element={<OwnerPropertiesPage />} />
          <Route path="/owner/properties/new" element={<OwnerPropertyWizardPage />} />
        </Route>
        <Route element={<RequireRole roles={['admin']} />}>
          <Route path="/admin" element={<div className="p-6">Admin console (Phase 3+)</div>} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}