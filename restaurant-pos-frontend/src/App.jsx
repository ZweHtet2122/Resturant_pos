import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useSelector } from 'react-redux';

import Landing from './pages/Landing';
import AdminLogin from './pages/AdminLogin';
import StaffLogin from './pages/StaffLogin';
import GuestLogin from './pages/GuestLogin';
import TableEntry from './pages/TableEntry';
import AdminDashboard from './pages/AdminDashboard';
import StaffDashboard from './pages/StaffDashboard';
import DrinkDashboard from './pages/DrinkDashboard';
import KitchenDashboard from './pages/KitchenDashboard';
import Menu from './pages/Menu';
import Cart from './pages/Cart';
import Bill from './pages/Bill';

import ProtectedRoute from './components/Common/ProtectedRoute';

function App() {
  const { isAuthenticated, role, isGuestAuthenticated } = useSelector(state => state.auth);
  console.log('App state - isAuthenticated:', isAuthenticated, 'role:', role);

  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/guest/login" element={<GuestLogin />} />
        <Route path="/table/:tableId" element={<TableEntry />} />

        {/* Guest */}
        <Route path="/menu" element={
          <ProtectedRoute isAuthenticated={isGuestAuthenticated} redirectTo="/guest/login">
            <Menu />
          </ProtectedRoute>
        } />
        <Route path="/cart" element={
          <ProtectedRoute isAuthenticated={isGuestAuthenticated} redirectTo="/guest/login">
            <Cart />
          </ProtectedRoute>
        } />
        <Route path="/bill" element={
          <ProtectedRoute isAuthenticated={isGuestAuthenticated} redirectTo="/guest/login">
            <Bill />
          </ProtectedRoute>
        } />

        {/* Admin */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute isAuthenticated={isAuthenticated} requiredRole="ADMIN" userRole={role} redirectTo="/admin/login">
            <AdminDashboard />
          </ProtectedRoute>
        } />

        {/* Staff */}
        <Route path="/staff/dashboard" element={
          <ProtectedRoute isAuthenticated={isAuthenticated} requiredRole="STAFF" userRole={role} redirectTo="/staff/login">
            <StaffDashboard />
          </ProtectedRoute>
        } />

        {/* Station – Drink */}
        <Route path="/station/drink" element={
          <ProtectedRoute isAuthenticated={isAuthenticated} requiredRole="DRINK" userRole={role} redirectTo="/staff/login">
            <DrinkDashboard />
          </ProtectedRoute>
        } />

        {/* Station – Kitchen */}
        <Route path="/station/kitchen" element={
          <ProtectedRoute isAuthenticated={isAuthenticated} requiredRole="KITCHEN" userRole={role} redirectTo="/staff/login">
            <KitchenDashboard />
          </ProtectedRoute>
        } />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default App;