const { signToken } = require("../utils/jwt");
const User = require("../models/User");
const { set } = require("mongoose");

// --- Utilidades ---
const isValidEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim());
const isBcryptHash = (s = "") => typeof s === "string" && /^\$2[aby]\$/.test(s);
const sanitize = (doc) => {
    if (!doc) return null;
    const obj = doc.toObject ? doc.toObject() : doc;
    delete obj.password;
    delete obj.createdAt;
    delete obj.updatedAt;
    return obj;
};
const allowedRoles = new Set(["admin", "user"]);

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
            name: user.name,
            role: user.role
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
                role: user.role,
                activo: user.activo
            }
        });

    } catch (err) {
        console.error("Error en login:", err);
        res.status(500).json({
            message: "Error interno del servidor durante el login."
        });
    }
};

exports.register = async (req, res) => {
    try {
        let { email, password, name, role, activo = true } = req.body || {};
        
        email = typeof email === "string" ? email.trim().toLowerCase() : email;
        name = typeof name === "string" ? name.trim() : name;

        if (!email || !password || !name || !role) {
            return res.status(400).json({ message: "Faltan campos requeridos." });
        }
        if (!isValidEmail(email)) return res.status(400).json({ message: "Email inválido." });
        if (isBcryptHash(password)) return res.status(400).json({ message: "Contraseña hasheada." });
        if (password.length < 8) return res.status(400).json({ message: "La contraseña debe tener al menos 8 caracteres." });
        if (!allowedRoles.has(role)) return res.status(400).json({ message: "Rol inválido." });

        const user = new User({ email, password, name, role, activo });
        await user.save();

        return res.status(201).json(sanitize(user));
    } catch (err) {
        if (err?.code === 11000) {
            const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "campo único";
            return res.status(409).json({ message: `Ya existe un usuario con ese ${field}.` });
        }
        if (err?.name === "ValidationError") {
            return res.status(422).json({ message: "Error de validación.", details: err.errors });
        }
        return res.status(500).json({ message: "Error al crear usuario.", error: err.message });
    }
};