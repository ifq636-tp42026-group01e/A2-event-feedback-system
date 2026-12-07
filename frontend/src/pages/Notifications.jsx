import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../axiosConfig';
import Alert from '../components/Alert';
import { useNotifications } from '../context/NotificationContext';

const formatDate = (date) =>
    new Date(date).toLocaleString('en-AU', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

const Notifications = () => {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const { decrementUnread, refreshUnreadCount } = useNotifications();

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const response = await axiosInstance.get('/api/notifications', {
                    headers: { Authorization: `Bearer ${user.token}` },
                });
                setNotifications(response.data);
                refreshUnreadCount(); // Refresh the unread count after fetching notifications
            } catch (error) {
                setErrorMessage('Could not load your notifications.');
            }
            setLoading(false);
        };
        fetchNotifications();
    }, [user.token, refreshUnreadCount]);

    const handleMarkAsRead = async (notification) => {
        setErrorMessage('');
        try {
            await axiosInstance.patch(
                `/api/notifications/${notification._id}/read`,
                {},
                {
                    headers: { Authorization: `Bearer ${user.token}` },
                },
            );
            setNotifications(
                notifications.map((item) =>
                    item._id === notification._id
                        ? { ...item, read: true }
                        : item,
                ),
            );
            // Decrement the unread count in the context
            decrementUnread();
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    'Could not mark notification as read.',
            );
        }
    };

    return (
        <div className="max-w-xl mx-auto mt-6 px-4">
            <h1 className="text-2xl font-bold mb-4">My Notifications</h1>

            <Alert type="error" message={errorMessage} />

            {loading && <p className="text-gray-600">Loading...</p>}

            {!loading && !errorMessage && notifications.length === 0 && (
                <div className="bg-white p-6 shadow-md rounded text-center">
                    <p className="text-gray-600 mb-4">
                        You haven't received any notifications yet
                    </p>
                </div>
            )}

            {notifications.map((notification) => (
                <div
                    key={notification._id}
                    className={`bg-white p-4 shadow-md rounded mb-3 ${!notification.read ? 'border-l-4 border-blue-600' : ''}`}
                >
                    <p>{notification.message}</p>
                    <p className="text-gray-600 text-sm">
                        {formatDate(notification.createdAt)}
                    </p>
                    {!notification.read && (
                        <button
                            onClick={() => handleMarkAsRead(notification)}
                            className="bg-blue-600 text-white px-3 py-1 rounded mt-2"
                        >
                            Mark as Read
                        </button>
                    )}
                </div>
            ))}
        </div>
    );
};

export default Notifications;
