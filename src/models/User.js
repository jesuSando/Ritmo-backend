const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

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
            select: false,
        },
        name: { type: String, required: true, trim: true },
        activo: { type: Boolean, default: true },
    },
    { timestamps: true }
);

UserSchema.pre("save", async function (next) {
    try {
        if (!this.isModified("password")) return next();
        if (typeof this.password === "string" && /^\$2[aby]\$/.test(this.password)) {
            return next();
        }
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (err) {
        next(err);
    }
});

// Método de comparación
UserSchema.methods.compare = function (pwd) {
    return bcrypt.compare(pwd, this.password);
};

module.exports = mongoose.model("User", UserSchema);
