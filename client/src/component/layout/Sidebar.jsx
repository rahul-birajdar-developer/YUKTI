import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../Authontication/AuthProvider";

const SideBar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const navigation = [
        { name: "Overview", path: "/", icon: "⌂" },
        { name: "Coding Rooms", path: "/coding-rooms", icon: "▣" },
        { name: "Practice", path: "/practice", icon: "⌘" },
        { name: "Mock Interviews", path: "/interviews", icon: "◷" },
        { name: "My Progress", path: "/progress", icon: "▥" },
        { name: "Profile", path: "/profile", icon: "⚙" },
    ];

    const displayName = user?.fullName || "Student";
    const initials = displayName
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "Y";
    const roleLabel =
        user?.role === "faculty"
            ? "Faculty Account"
            : user?.role === "admin"
                ? "Admin Account"
                : "Student Account";

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <aside className="sidebar">
            <div className="brand">
                <div className="brand-icon">Y</div>
                <div>
                    <h2>YUKTI</h2>
                    <span>Think. Code. Collaborate.</span>
                </div>
            </div>

            <div className="nav-label">WORKSPACE</div>

            <nav>
                {navigation.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/"}
                        className={({ isActive }) =>
                            `nav-item ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="nav-icon">{item.icon}</span>
                        {item.name}
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-bottom">
                <div className="help-card">
                    <div className="help-icon">?</div>
                    <strong>Need some help?</strong>
                    <p>Keep learning and improving your coding skills.</p>
                </div>

                <div className="profile">
                    <div className="avatar">
                        {user?.avatar?.url ? (
                            <img src={user.avatar.url} alt={displayName} />
                        ) : (
                            initials
                        )}
                    </div>
                    <div className="profile-info">
                        <strong>{displayName}</strong>
                        <span>{roleLabel}</span>
                    </div>
                    <button
                        type="button"
                        className="profile-menu"
                        onClick={handleLogout}
                        title="Log out"
                        aria-label="Log out"
                    >
                        Logout
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default SideBar;
