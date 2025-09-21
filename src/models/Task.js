const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema({
    _id: { type: String },
    userId: { type: String, index: true, required: true },
    title: { type: String, required: true },
    description: { type: String },
    date: { type: Date, index: true, required: true },
    category: { type: String, enum: ["gym", "study", "social", "personal", "leisure"], required: true },
    priority: { type: String, enum: ["high", "medium", "low"], required: true },
    state: { type: String, enum: ["pending", "in_progress", "done"], default: "pending" },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, index: true, default: () => new Date() },
    rev: { type: Number, index: true, default: 0 },
    deleted: { type: Boolean, default: false },
});

TaskSchema.index({ userId: 1, date: 1 });

module.exports = mongoose.model("Task", TaskSchema);
