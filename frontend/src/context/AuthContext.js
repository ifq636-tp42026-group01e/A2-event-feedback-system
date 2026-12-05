import React, { createContext, useState, useContext } from 'react';

const AuthContext = createContext();

// each role lands on a different home page
export const getHomePath = (user) => {
    if (!user) return '/login';

    switch (user.role) {
        case 'admin':
            return '/admin/requests';
        case 'organiser':
            return '/events/mine';
        case 'attendee':
            return '/events/open';
        default:
            // unknown role
            return '/login';
    }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('user');
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const login = (userData) => {
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('user');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
