const { verifyToken } = require("../utils/jwt");

module.exports = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization || "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
        if (!token) {
            return res.status(401).json({ message: "Token faltante." });
        }

        const payload = verifyToken(token);
        req.user = { id: payload.id, email: payload.email, name: payload.name };
        next();
    } catch (err) {
        return res.status(401).json({ message: "Token inválido o expirado." });
    }
};