import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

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
                        {user.role === 'admin' && (
                            <Link to="/admin/requests" className="mr-4">
                                Requests
                            </Link>
                        )}
                        {user.role === 'organiser' && (
                            <Link to="/events/mine" className="mr-4">
                                My events
                            </Link>
                        )}
                        {user.role === 'attendee' && (
                            <>
                                <Link to="/events/open" className="mr-4">
                                    Events
                                </Link>
                                <Link to="/feedback/mine" className="mr-4">
                                    My feedback
                                </Link>
                            </>
                        )}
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
