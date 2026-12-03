const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { createRoleUser } = require('../roles/userFactory');

const protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        token = req.headers.authorization.split(' ')[1];
    }

    // covers no header and an empty "Bearer" header
    if (!token) {
        return res.status(401).json({ message: 'Not authorized, no token' });
    }

    // verify token
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id).select('-password');
    } catch (error) {
        return res
            .status(401)
            .json({ message: 'Not authorized, token failed' });
    }

    // verify user
    if (!req.user) {
        return res
            .status(401)
            .json({ message: 'Not authorized, user not found' });
    }

    // role object for permission checks
    // req.user is left as the mongoose document (all fields, .save() etc.) so existing controllers don't break
    // req.roleUser only has the basic fields + permission methods like canEditEvent()
    try {
        req.roleUser = createRoleUser(req.user);
    } catch (error) {
        return res
            .status(403)
            .json({ message: 'Not authorized, unknown role' });
    }

    // errors after try/catch block aren't reported as a bad token
    next();
};

const requireRole = (role) => {
    return (req, res, next) => {
        if (req.user && req.user.role === role) {
            return next();
        }
        res.status(403).json({
            message: 'Forbidden, ' + role + ' access only',
        });
    };
};

module.exports = { protect, requireRole };
