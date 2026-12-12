import {
    createContext,
    useState,
    useContext,
    useEffect,
    useCallback,
} from 'react';
import { useAuth } from './AuthContext';
import axiosInstance from '../axiosConfig';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
    const { user } = useAuth();
    const [unreadCount, setUnreadCount] = useState(0);

    const refreshUnreadCount = useCallback(async () => {
        if (!user) {
            setUnreadCount(0);
            return;
        }
        try {
            const response = await axiosInstance.get(
                '/api/notifications/unread-count',
                {
                    headers: { Authorization: `Bearer ${user.token}` },
                },
            );
            setUnreadCount(response.data.count);
        } catch (error) {
            console.error('Error fetching unread notifications count:', error);
        }
    }, [user]);

    useEffect(() => {
        refreshUnreadCount();
    }, [refreshUnreadCount]);

    const decrementUnread = () => {
        setUnreadCount((prevCount) => Math.max(prevCount - 1, 0));
    };

    return (
        <NotificationContext.Provider
            value={{ unreadCount, refreshUnreadCount, decrementUnread }}
        >
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => useContext(NotificationContext);
