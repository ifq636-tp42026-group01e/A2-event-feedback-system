import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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
