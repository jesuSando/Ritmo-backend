const bcrypt = require("bcryptjs");
const User = require("../models/User");

// --- Utilidades ---
const sanitize = (doc) => {
    if (!doc) return null;
    const obj = doc.toObject ? doc.toObject() : doc;
    delete obj.password;
    return obj;
};

const isValidEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim());
const isBcryptHash = (s = "") => typeof s === "string" && /^\$2[aby]\$/.test(s);

// crear usuario
exports.createUser = async (req, res) => {
    try {
        let { email, password, name, activo = true } = req.body || {};
        
        email = typeof email === "string" ? email.trim().toLowerCase() : email;
        name = typeof name === "string" ? name.trim() : name;

        if (!email || !password || !name) {
            return res.status(400).json({ message: "Faltan campos requeridos." });
        }
        if (!isValidEmail(email)) return res.status(400).json({ message: "Email inválido." });
        if (isBcryptHash(password)) return res.status(400).json({ message: "Contraseña hasheada." });
        if (password.length < 8) return res.status(400).json({ message: "La contraseña debe tener al menos 8 caracteres." });

        const user = new User({ email, password, name, activo });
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

//listar usuarios
exports.getUsers = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
        const search = (req.query.search || "").trim();
        const activo = req.query.activo === undefined ? undefined : req.query.activo === "true";

        const filter = {};
        if (search) {
            const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
            filter.$or = [{ name: rx }, { email: rx }];
        }
        if (activo !== undefined) filter.activo = activo;

        const [items, total] = await Promise.all([
            User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("-password"),
            User.countDocuments(filter),
        ]);

        return res.json({
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
            items,
        });
    } catch (err) {
        return res.status(500).json({ message: "Error al listar usuarios.", error: err.message });
    }
};

//listar por ID
exports.getUserById = async (req, res) => {
    try {
        const id = req.params.id;
        const user = await User.findById(id).select("-password");
        if (!user) return res.status(404).json({ message: "Usuario no encontrado." });
        return res.json(user);
    } catch (err) {
        if (err?.name === "CastError") {
            return res.status(400).json({ message: "ID inválido." });
        }
        return res.status(500).json({ message: "Error al obtener usuario.", error: err.message });
    }
};

exports.updateUser = async (req, res) => {
    try {
        const id = req.params.id;
        const payload = req.body || {};
        const user = await User.findById(id);
        if (!user) return res.status(404).json({ message: "Usuario no encontrado." });

        const updatable = ["email", "password", "name", "activo"];
        for (const key of updatable) {
            if (payload[key] === undefined) continue;

            if (key === "email") {
                const newEmail = String(payload.email).trim().toLowerCase();
                if (!isValidEmail(newEmail)) return res.status(400).json({ message: "Email inválido." });
                user.email = newEmail;
                continue;
            }

            if (key === "password") {
                if (!payload.password) continue;
                if (isBcryptHash(payload.password)) return res.status(400).json({ message: "Contraseña Hasheada." });
                if (payload.password.length < 8) return res.status(400).json({ message: "La contraseña debe tener al menos 8 caracteres." });
                user.password = payload.password; // el pre('save') la hashea
                continue;
            }

            user[key] = payload[key];
        }

        await user.save();
        return res.json(sanitize(user));
    } catch (err) {
        if (err?.code === 11000) {
            const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "campo único";
            return res.status(409).json({ message: `Ya existe un usuario con ese ${field}.` });
        }
        if (err?.name === "ValidationError") {
            return res.status(422).json({ message: "Error de validación.", details: err.errors });
        }
        if (err?.name === "CastError") {
            return res.status(400).json({ message: "ID inválido." });
        }
        return res.status(500).json({ message: "Error al actualizar usuario.", error: err.message });
    }
};

//eliminar usuario
exports.deleteUser = async (req, res) => {
    try {
        const id = req.params.id;
        const target = await User.findById(id).select("-password");
        if (!target) return res.status(404).json({ message: "Usuario no encontrado." });
        await target.deleteOne();
        return res.json({ message: "Usuario eliminado.", user: target });
    } catch (err) {
        if (err?.name === "CastError") {
            return res.status(400).json({ message: "ID inválido." });
        }
        return res.status(500).json({ message: "Error al eliminar usuario.", error: err.message });
    }
};

// activar/desactivar usuario
exports.toggleActivo = async (req, res) => {
    try {
        const id = req.params.id;
        const user = await User.findById(id);
        if (!user) return res.status(404).json({ message: "Usuario no encontrado." });
        user.activo = !user.activo;
        await user.save();
        return res.json(sanitize(user));
    } catch (err) {
        if (err?.name === "CastError") {
            return res.status(400).json({ message: "ID inválido." });
        }
        return res.status(500).json({ message: "Error al actualizar estado.", error: err.message });
    }
};

//obtener perfil
exports.me = async (req, res) => {
    try {
        const user = await User.findById(req.user?.id).lean();
        if (!user) return res.status(404).json({ message: "Usuario no encontrado." });
        res.json({
            id: user._id,
            email: user.email,
            name: user.name,
            activo: user.activo,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        });
    } catch (err) {
        console.error("Error en /me:", err);
        res.status(500).json({ message: "Error interno del servidor." });
    }
};