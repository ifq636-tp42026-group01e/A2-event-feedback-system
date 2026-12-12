import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

// links for each role
const navLinks = {
    admin: [{ to: '/admin/requests', label: 'Requests' }],
    organiser: [{ to: '/events/mine', label: 'My events' }],
    attendee: [
        { to: '/events/open', label: 'Events' },
        { to: '/feedback/mine', label: 'My feedback' },
        { to: '/account', label: 'My account' },
    ],
};

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { unreadCount } = useNotifications();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="bg-blue-600 text-white p-4 flex justify-between items-center">
            <Link to="/" className="text-2xl font-bold">
                Event Feedback
            </Link>
            <div>
                {user ? (
                    <>
                        {(navLinks[user.role] || []).map((link) => (
                            <Link key={link.to} to={link.to} className="mr-4">
                                {link.label}
                            </Link>
                        ))}
                        {/* bell is shown for every role */}
                        <Link
                            to="/notifications"
                            className="mr-4 relative"
                            aria-label="Notifications"
                        >
                            🔔
                            {unreadCount > 0 && (
                                <span className="absolute -top-0 -right-3 inline-flex items-center justify-center px-1.5 py-1 text-xs leading-none text-white bg-red-500 rounded-full">
                                    {unreadCount}
                                </span>
                            )}
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="bg-red-500 px-4 py-2 rounded hover:bg-red-700"
                        >
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="mr-4">
                            Login
                        </Link>
                        <Link
                            to="/register"
                            className="bg-green-500 px-4 py-2 rounded hover:bg-green-700"
                        >
                            Register
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;