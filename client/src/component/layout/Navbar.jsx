import { useLocation } from "react-router-dom";
import { useAuth } from "../../Authontication/AuthProvider";

const PAGE_TITLES = {
    "/": "Overview",
    "/coding-rooms": "Coding Rooms",
    "/practice": "Practice",
    "/interviews": "Mock Interviews",
    "/progress": "My Progress",
    "/profile": "Profile",
};

const Navbar = () => {
    const location = useLocation();
    const { user } = useAuth();

    const activePage = location.pathname.startsWith("/coding-rooms/")
        ? "Room Workspace"
        : PAGE_TITLES[location.pathname] || "Overview";
    const displayName = user?.fullName || "Student";
    const initials = displayName
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "Y";

    return (
        <header className="topbar">
            <div className="breadcrumb">
                Workspace <span>/</span> {activePage}
            </div>

            <div className="topbar-right">
                <div className="online-status">
                    <span className="status-dot"></span>
                    Online
                </div>
                <button
                    type="button"
                    className="notification"
                    aria-label="Notifications"
                    title="Notifications"
                >
                    ♧
                </button>
                <div className="avatar small">
                    {user?.avatar?.url ? (
                        <img src={user.avatar.url} alt={displayName} />
                    ) : (
                        initials
                    )}
                </div>
            </div>
        </header>
    );
};

export default Navbar;
