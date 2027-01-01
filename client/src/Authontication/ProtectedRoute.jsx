// Navigate performs a redirect in React Router.
// Outlet renders whichever nested child route is protected by this guard (see App.jsx).
// useLocation reads the URL the user tried to visit so we can send them back after login.
import { Navigate, Outlet, useLocation } from "react-router-dom";
// Read the authenticated user and session-checking status from AuthProvider.
import { useAuth } from "./AuthProvider";

/**
 * Route guard component for private pages.
 * Blocks unauthenticated visitors and redirects them to `/login` while remembering
 * the page they originally wanted to open.
 */
export default function ProtectedRoute() {
    const { user, loading } = useAuth();
    const location = useLocation();

    // While AuthProvider is still verifying cookies with `/api/users/me`,
    // show a loading screen instead of prematurely redirecting a logged-in user.
    if (loading) {
        return <div className="auth-loading">Checking your session…</div>;
    }

    // If no user is logged in, redirect to `/login`.
    // `replace` avoids keeping the blocked URL in Back history, and `state={{ from: location }}`
    // lets Auth.jsx return the user to this exact page after they log in.
    if (!user) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    // User is authenticated: render the requested nested route (for example Dashboard or Profile).
    return <Outlet />;
}
