module.exports = function auth(required = true) {
    return(req, res, next) => {
        const hdr = req.headers.authorization || "";
        const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;

        if (!token) {
            if (required) return res.status(401).json({ message: "Token Requierido" });
            else return next();
        }

        try {
            const payload = verifyToken(token);
            req.user = { id: payload.id, email: payload.email };
            next();
        } catch (error) {
            return res.status(401).json({ message: "Token Inválido o Expirado" });
        }
    };
};