const { signToken } = require("../utils/jwt");
const User = require("../models/User");

// --- Utilidades ---
const isValidEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim());

// --- Login ---
exports.login = async (req, res) => {
    try {
        const { email, password, remember = false } = req.body;

        // Validaciones básicas
        if (!email || !password) {
            return res.status(400).json({
                message: "Email y contraseña son requeridos."
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Formato de email inválido."
            });
        }

        const user = await User.findByEmailWithPassword(email);
        if (!user) return res.status(401).json({ message: "Credenciales inválidas." });
        if (!user.activo) return res.status(401).json({ message: "Usuario desactivado. Contacta al administrador." });

        const ok = await user.compare(password);
        if (!ok) return res.status(401).json({ message: "Credenciales inválidas." });

        const token = signToken({
            id: user._id,
            email: user.email,
            name: user.name
        },
            remember ? null : "7d"
        );

        res.json({
            message: "Login exitoso",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                activo: user.activo,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }
        });

    } catch (err) {
        console.error("Error en login:", err);
        res.status(500).json({
            message: "Error interno del servidor durante el login."
        });
    }
};