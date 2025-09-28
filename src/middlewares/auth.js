const { verifyToken } = require("../utils/jwt");

module.exports = function authRole(...allowedRoles) {
  // returned middleware
  return (req, res, next) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

      if (!token) return res.status(401).json({ message: 'Token faltante.' });

      const payload = verifyToken(token);

      req.user = {
        id: payload.id,
        email: payload.email,
        role: payload.role,
        name: payload.name
      };

      if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ message: 'No tienes permisos para acceder a este recurso.' });
      }

      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') return res.status(401).json({ message: 'Token expirado.' });
      if (err.name === 'JsonWebTokenError') return res.status(401).json({ message: 'Token inválido.' });
      console.error('authRole error:', err);
      return res.status(401).json({ message: 'Token inválido o expirado.' });
    }
  };
};