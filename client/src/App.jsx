// React Router components control navigation without reloading the whole browser page.
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
// Global layout styles for the sidebar, top navbar, and shared dashboard UI.
import "./App.css";

// Shared layout components visible on every authenticated page.
import SideBar from "./component/layout/Sidebar";
import Navbar from "./component/layout/Navbar";

// Main page components rendered inside the dashboard layout.
import Dashboard from "./component/pages/Dashboard";
import CodingRoom from "./component/pages/CodingRoom";
import CodingRoomWorkspace from "./component/pages/CodingRoomWorkspace";
import PracticeRoom from "./component/pages/PracticeRoom";
import MockInterview from "./component/pages/MockInterview";
import MyProgress from "./component/pages/MyProgress";
import Profile from "./component/pages/Profile";

// Authentication page, shared auth state provider, and route guard.
import Auth from "./Authontication/Auth";
import { AuthProvider, useAuth } from "./Authontication/AuthProvider";
import ProtectedRoute from "./Authontication/ProtectedRoute";

/**
 * Dashboard layout wrapper for authenticated pages.
 * Keeps the sidebar and top navbar visible while swapping the page content based on the URL.
 */
function AppLayout() {
  return (
    <div className="app-layout">
      {/* Left navigation menu */}
      <SideBar />

      <main className="main-content">
        {/* Top bar displaying the current page title, status, and user avatar */}
        <Navbar />

        {/* Only the Route matching the current URL renders below the navbar */}
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/coding-rooms" element={<CodingRoom />} />
          {/* `:roomId` is a dynamic URL parameter read with useParams() inside CodingRoomWorkspace */}
          <Route path="/coding-rooms/:roomId" element={<CodingRoomWorkspace />} />
          <Route path="/practice" element={<PracticeRoom />} />
          <Route path="/interviews" element={<MockInterview />} />
          <Route path="/progress" element={<MyProgress />} />
          <Route path="/profile" element={<Profile />} />
          {/* If a logged-in user visits an unknown path, send them back to the Dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

/**
 * Wrapper for public login and registration routes.
 * Prevents already logged-in users from seeing the login/signup form again.
 */
function PublicAuthRoute() {
  // Read the current logged-in user and initial session check state from AuthContext.
  const { user, loading } = useAuth();

  // Wait until AuthProvider finishes checking `/api/users/me` before deciding where to go.
  if (loading) {
    return <div className="auth-loading">Checking your session…</div>;
  }

  // If the user is already authenticated, redirect them to the main dashboard.
  // `replace` prevents the login page from staying in the browser's back history.
  if (user) {
    return <Navigate to="/" replace />;
  }

  // Otherwise, render the Login / Sign Up page.
  return <Auth />;
}

/**
 * Root application component.
 * Wraps routes inside BrowserRouter (URL tracking) and AuthProvider (global user session).
 */
function App() {
  return (
    <BrowserRouter>
      {/* AuthProvider must sit inside BrowserRouter so auth state is shared across all routes */}
      <AuthProvider>
        <Routes>
          {/* Public authentication pages accessible when logged out */}
          <Route path="/login" element={<PublicAuthRoute />} />
          <Route path="/register" element={<PublicAuthRoute />} />

          {/* ProtectedRoute checks if the user is logged in before allowing access to AppLayout */}
          <Route element={<ProtectedRoute />}>
            <Route path="/*" element={<AppLayout />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
