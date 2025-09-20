// src/models/User.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || "10", 10);

const UserSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            index: true,
            trim: true,
            lowercase: true,
        },
        password: {
            type: String,
            required: true,
            select: false, // ocúltala por defecto para evitar filtrarla
        },
        name: { type: String, required: true, trim: true },
        activo: { type: Boolean, default: true },
    },
    { timestamps: true }
);

// ✅ HASHEO EN CREATE/SAVE
UserSchema.pre("save", async function (next) {
    try {
        if (!this.isModified("password")) return next();
        // si ya viene hasheada, no re-hashear
        if (typeof this.password === "string" && /^\$2[aby]\$/.test(this.password)) return next();
        const salt = await bcrypt.genSalt(ROUNDS);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (err) { next(err); }
});

// ✅ HASHEO TAMBIÉN EN findOneAndUpdate
UserSchema.pre("findOneAndUpdate", async function (next) {
    try {
        const update = this.getUpdate() || {};
        const set = update.$set || update;

        if (set.password) {
            const alreadyHashed = typeof set.password === "string" && /^\$2[aby]\$/.test(set.password);
            if (!alreadyHashed) {
                const salt = await bcrypt.genSalt(ROUNDS);
                set.password = await bcrypt.hash(set.password, salt);
                if (update.$set) update.$set = set; else this.setUpdate(set);
            }
        }
        next();
    } catch (err) { next(err); }
});

// Comparación robusta (recarga el hash si no vino por select:false)
UserSchema.methods.compare = async function (pwd) {
    if (!this.password) {
        const fresh = await this.constructor.findById(this._id).select("+password");
        if (!fresh || !fresh.password) return false;
        return bcrypt.compare(pwd, fresh.password);
    }
    return bcrypt.compare(pwd, this.password);
};

// Atajo para login: trae +password
UserSchema.statics.findByEmailWithPassword = function (email) {
    return this.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
};

// Nunca exponer password/__v
const strip = (_, ret) => { delete ret.password; delete ret.__v; return ret; };
UserSchema.set("toJSON", { transform: strip });
UserSchema.set("toObject", { transform: strip });

module.exports = mongoose.model("User", UserSchema);
