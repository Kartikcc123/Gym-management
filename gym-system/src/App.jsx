// import React from 'react';
// import { Routes, Route, Navigate } from 'react-router-dom';

// // Pages
// import LandingPage from './pages/LandingPage';
// import Dashboard from './pages/Dashboard';
// import Login from './pages/Login';
// import Register from './pages/Register';
// import ForgotPassword from './pages/ForgotPassword';
// import ResetPassword from './pages/ResetPassword';
// import AboutUs from './pages/AboutUS';
// import PaymentPage from './pages/PaymentPage';
// import PlanDetails from './pages/PlanDetails';
// import AdminPanel from './pages/AdminPanel';
// import OwnerProfile from './pages/owner/OwnerProfile';
// import GymSettings from './pages/owner/GymSettings';
// import Billing from './pages/owner/Billing';
// import FinanceView from './views/FinanceView';
// import BlogView from './views/BlogView';

// // Route Guards
// import ProtectedRoute from './components/auth/ProtectedRoute';
// import RoleRoute from './components/auth/RoleRoute';

// const App = () => {
//   return (
//     <Routes>
//       {/* Public Routes */}
//       <Route path="/" element={<LandingPage />} />
//       <Route path="/login" element={<Login />} />
//       <Route path="/register" element={<Register />} />
//       <Route path="/forgotpassword" element={<ForgotPassword />} />
//       <Route path="/reset-password/:token" element={<ResetPassword />} />
//       <Route path="/AboutUs" element={<AboutUs />} />
//       <Route path="/BlogView" element={<BlogView />} />

//       {/* Authenticated Member Routes */}
//       <Route element={<ProtectedRoute />}>
//         <Route path="/dashboard" element={<Dashboard />} />
//         <Route path="/plan-details" element={<PlanDetails />} />
//         <Route path="/payment" element={<PaymentPage />} />
//       </Route>

//       {/* Admin / Manager Protected Routes */}
//       <Route element={<RoleRoute allowedRoles={['admin', 'manager']} />}>
//         <Route path="/admin" element={<AdminPanel />} />
//         <Route path="/owner/profile" element={<OwnerProfile />} />
//         <Route path="/owner/settings" element={<GymSettings />} />
//         <Route path="/owner/billing" element={<Billing />} />
//         <Route path="/finance" element={<FinanceView />} />
//       </Route>

//       {/* Catch-all: Redirect unknown URLs to Home */}
//       <Route path="*" element={<Navigate to="/" replace />} />
//     </Routes>
//   );
// };

// export default App;
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';

import LandingPage from './pages/LandingPage';
import AboutUs from './pages/AboutUS'
import TrainersPage from './pages/Trainerspage';
import PlansPage from './pages/planspage';
import ContactTrialPage from './pages/ContactTrialpage';
import BlogPage from './pages/Blogspage';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import PaymentPage from './pages/PaymentPage';

import MemberDashboard from './pages/MemberDashboard';
import TrainerDashboard from './pages/TrainerDashboard';
import AdminDashboard from './pages/AdminDashboard';

import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleRoute from './components/auth/RoleRoute';

const App = () => (
  <AnimatePresence mode="wait">
    <Routes>
      {/* Public Experience */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/AboutUs" element={<Navigate to="/about" replace />} />
      <Route path="/trainers" element={<TrainersPage />} />
      <Route path="/plans" element={<PlansPage />} />
      <Route path="/contact" element={<ContactTrialPage />} />
      <Route path="/blog" element={<BlogPage />} />
      <Route path="/BlogView" element={<Navigate to="/blog" replace />} />

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/forgotpassword" element={<Navigate to="/forgot-password" replace />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      {/* Authenticated Member & Checkout */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<MemberDashboard />} />
        <Route path="/payment" element={<PaymentPage />} />
      </Route>

      {/* Trainer Protected */}
      <Route element={<RoleRoute allowedRoles={['trainer', 'admin', 'manager']} />}>
        <Route path="/trainer" element={<TrainerDashboard />} />
      </Route>

      {/* Admin / Manager Protected */}
      <Route element={<RoleRoute allowedRoles={['admin', 'manager']} />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </AnimatePresence>
);

export default App;