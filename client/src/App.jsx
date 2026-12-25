import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";

import SideBar from "./component/layout/Sidebar";
import Navbar from "./component/layout/Navbar";

import Dashboard from "./component/pages/Dashboard";
import CodingRoom from "./component/pages/CodingRoom";
import CodingRoomWorkspace from "./component/pages/CodingRoomWorkspace";
import PracticeRoom from "./component/pages/PracticeRoom";
import MockInterview from "./component/pages/MockInterview";
import MyProgress from "./component/pages/MyProgress";
import Profile from "./component/pages/Profile";
import Auth from "./Authontication/Auth";
import { AuthProvider, useAuth } from "./Authontication/AuthProvider";
import ProtectedRoute from "./Authontication/ProtectedRoute";

// Dashboard layout
function AppLayout() {
  return (
    <div className="app-layout">
      <SideBar />
      <main className="main-content">
        <Navbar />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/coding-rooms" element={<CodingRoom />} />
          <Route path="/coding-rooms/:roomId" element={<CodingRoomWorkspace />} />
          <Route path="/practice" element={<PracticeRoom />} />
          <Route path="/interviews" element={<MockInterview />} />
          <Route path="/progress" element={<MyProgress />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

// Redirect authenticated users away from /login and /register
function PublicAuthRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="auth-loading">Checking your session…</div>;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <Auth />;
}

// Main application
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public authentication pages */}
          <Route path="/login" element={<PublicAuthRoute />} />
          <Route path="/register" element={<PublicAuthRoute />} />

          {/* Protected dashboard pages */}
          <Route element={<ProtectedRoute />}>
            <Route path="/*" element={<AppLayout />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
