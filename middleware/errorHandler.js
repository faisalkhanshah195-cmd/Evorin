
export function notFound(req, res, next) {

    res.status(404).json({
        success: false,
        message: "Route not found."
    });
}

export function errorHandler(err, req, res, next) {

    console.error(err);

    if (err.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Please check the submitted information."
        });
    }

    if (err.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "That record already exists."
        });
    }

    res.status(err.statusCode || 500).json({
        success: false,
        message: err.statusCode
            ? err.message
            : "Internal server error."
    });
}
