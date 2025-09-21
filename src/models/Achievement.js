const mongoose = require("mongoose");

const AchievementSchema = new mongoose.Schema({
    _id: { type: String },
    userId: { type: String, index: true, required: true },
    key: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    unlockedAt: { type: Date },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, index: true, default: () => new Date() },
    rev: { type: Number, index: true, default: 0 },
    deleted: { type: Boolean, default: false },
});

AchievementSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("Achievement", AchievementSchema);
