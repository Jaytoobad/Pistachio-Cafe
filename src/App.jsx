import { lazy, Suspense, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './lib/context/AuthContext';
import { ToastProvider } from './lib/context/ToastContext';
import { CartProvider } from './storefront/context/CartContext';
import { SettingsProvider } from './storefront/context/SettingsContext';
import PageLoader from './lib/components/PageLoader';
import ProtectedAdminRoute from './lib/components/ProtectedAdminRoute';
import StorefrontLayout from './storefront/components/StorefrontLayout';
import { lazyWithFallback } from './lib/lazyWithFallback';

// Admin
const AdminLogin = lazyWithFallback(() => import('./admin/pages/Login'));
const AdminLayout = lazyWithFallback(() => import('./admin/layout/AdminLayout'));
const AdminToday = lazyWithFallback(() => import('./admin/pages/Today'));
const AdminOrders = lazyWithFallback(() => import('./admin/pages/Orders'));
const AdminMenuSections = lazyWithFallback(() => import('./admin/pages/MenuSections'));
const AdminDishes = lazyWithFallback(() => import('./admin/pages/Dishes'));
const AdminRiders = lazyWithFallback(() => import('./admin/pages/Riders'));
const AdminEvents = lazyWithFallback(() => import('./admin/pages/Events'));
const AdminCustomers = lazyWithFallback(() => import('./admin/pages/Customers'));
const AdminReviews = lazyWithFallback(() => import('./admin/pages/Reviews'));
const AdminSubscribers = lazyWithFallback(() => import('./admin/pages/Subscribers'));
const AdminSettings = lazyWithFallback(() => import('./admin/pages/Settings'));
const AdminStaff = lazyWithFallback(() => import('./admin/pages/Staff'));
const AdminReport = lazyWithFallback(() => import('./admin/pages/Report'));

// Storefront (customer-facing)
const StoreHome = lazyWithFallback(() => import('./storefront/pages/Home'));
const StoreMenu = lazyWithFallback(() => import('./storefront/pages/Menu'));
const StoreCart = lazyWithFallback(() => import('./storefront/pages/Cart'));
const StoreCheckout = lazyWithFallback(() => import('./storefront/pages/Checkout'));
const StoreTrack = lazyWithFallback(() => import('./storefront/pages/Track'));
const StoreVisit = lazyWithFallback(() => import('./storefront/pages/Visit'));
const StoreGallery = lazyWithFallback(() => import('./storefront/pages/Gallery'));
const StoreReviews = lazyWithFallback(() => import('./storefront/pages/Reviews'));
const StoreContact = lazyWithFallback(() => import('./storefront/pages/Contact'));
const StoreNotFound = lazyWithFallback(() => import('./storefront/pages/NotFound'));
const StoreAbout = lazyWithFallback(() => import('./storefront/pages/About'));
const StoreEvents = lazyWithFallback(() => import('./storefront/pages/Events'));
const StorePrivacy = lazyWithFallback(() => import('./storefront/pages/policy/Privacy'));
const StoreTerms = lazyWithFallback(() => import('./storefront/pages/policy/Terms'));
const StoreDeliveryInfo = lazyWithFallback(() => import('./storefront/pages/policy/DeliveryInfo'));

export default function App() {
  const location = useLocation();

  const from = useCallback(() => {
    const fromState = location.state?.from;
    return fromState || { pathname: '/' };
  }, [location]);

  return (
    <AuthProvider>
      <ToastProvider>
        <CartProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
                {/* Admin routes - unchanged */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedAdminRoute>
                      <AdminLayout />
                    </ProtectedAdminRoute>
                  }
                >
                  <Route index element={<AdminToday />} />
                  <Route path="today" element={<Navigate to="/admin" replace />} />
                  <Route path="orders" element={<AdminOrders />} />
                  <Route path="menu" element={<AdminMenuSections />} />
                  <Route path="dishes" element={<AdminDishes />} />
                  <Route path="riders" element={<AdminRiders />} />
                  <Route path="events" element={<AdminEvents />} />
                  <Route path="customers" element={<AdminCustomers />} />
                  <Route path="reviews" element={<AdminReviews />} />
                  <Route path="subscribers" element={<AdminSubscribers />} />
                  <Route path="settings" element={<AdminSettings />} />
                  <Route path="staff" element={<AdminStaff />} />
                  <Route path="report" element={<AdminReport />} />
                  <Route
                    path="*"
                    element={
                      <ProtectedAdminRoute>
                        <Navigate to="/admin" replace />
                      </ProtectedAdminRoute>
                    }
                  />
                </Route>

                {/* Storefront routes inside the shared storefront layout */}
                <Route element={<SettingsProvider><StorefrontLayout /></SettingsProvider>}>
                  <Route index element={<StoreHome />} />
                  <Route path="menu" element={<StoreMenu />} />
                  <Route path="cart" element={<StoreCart />} />
                  <Route path="checkout" element={<StoreCheckout />} />
                  <Route path="track" element={<StoreTrack />} />
                  <Route path="track/:code" element={<StoreTrack />} />
                  <Route path="about" element={<StoreAbout />} />
                  <Route path="our-story" element={<Navigate to="/about" replace />} />
                  <Route path="events" element={<StoreEvents />} />
                  <Route path="visit" element={<StoreVisit />} />
                  <Route path="gallery" element={<StoreGallery />} />
                  <Route path="reviews" element={<StoreReviews />} />
                  <Route path="contact" element={<StoreContact />} />
                  <Route path="privacy" element={<StorePrivacy />} />
                  <Route path="terms" element={<StoreTerms />} />
                  <Route path="delivery-info" element={<StoreDeliveryInfo />} />
                  <Route path="*" element={<StoreNotFound />} />
                </Route>
              </Routes>
          </Suspense>
        </CartProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
