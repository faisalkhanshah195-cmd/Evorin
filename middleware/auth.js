export const isAuthenticated = (req, res, next) => {

    if (!req.session.userId) {
        return res.status(401).json({
            success: false,
            message: "Please log in first."
        });
    }

    next();
};

export const isAdmin = (req, res, next) => {

    if (req.session.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required."
        });
    }

    next();
};