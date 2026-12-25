import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { useLiveAdminData } from './hooks/useLiveAdminData';
import { CatalogPage } from './pages/CatalogPage';
import { DashboardPage } from './pages/DashboardPage';
import { DealersPage } from './pages/DealersPage';
import { LoginPage } from './pages/LoginPage';
import { OrdersPage } from './pages/OrdersPage';
import { ServicesPage } from './pages/ServicesPage';

function AdminRoutes() {
  const { user, loading: authLoading } = useAuth();
  const data = useLiveAdminData(Boolean(user));

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Checking admin session...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const pendingOrdersCount = data.orders.filter((o) => o.orderStatus === 'placed').length;
  const pendingDealersCount = data.dealerApplications.filter((d) => d.status === 'pending').length;
  const pendingServicesCount = data.services.filter((s) => s.status === 'pending').length;

  return (
    <AdminLayout
      pendingOrdersCount={pendingOrdersCount}
      pendingDealersCount={pendingDealersCount}
      pendingServicesCount={pendingServicesCount}
    >
      {data.error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Firestore sync error: {data.error}
        </div>
      )}

      {data.loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Connecting to Firestore real-time streams...
        </div>
      ) : (
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                orders={data.orders}
                dealerApplications={data.dealerApplications}
                services={data.services}
                products={data.products}
              />
            }
          />
          <Route path="/orders" element={<OrdersPage orders={data.orders} />} />
          <Route
            path="/dealers"
            element={<DealersPage applications={data.dealerApplications} />}
          />
          <Route path="/services" element={<ServicesPage requests={data.services} />} />
          <Route path="/catalog" element={<CatalogPage products={data.products} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </AdminLayout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
