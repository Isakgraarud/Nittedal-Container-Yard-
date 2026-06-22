import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute, AdminRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { BrowseContainerPage } from './pages/BrowseContainerPage';
import { BrowseCategoryPage } from './pages/BrowseCategoryPage';
import { LogItemPage } from './pages/LogItemPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminContainersPage } from './pages/admin/AdminContainersPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <HomePage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/search"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <SearchPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/browse/containers"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <BrowseContainerPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/browse/categories"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <BrowseCategoryPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/log"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <LogItemPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/items/:id"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <ItemDetailPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AppShell>
                    <AdminLayout />
                  </AppShell>
                </AdminRoute>
              }
            >
              <Route index element={<Navigate to="/admin/containers" replace />} />
              <Route path="containers" element={<AdminContainersPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="users" element={<AdminUsersPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
