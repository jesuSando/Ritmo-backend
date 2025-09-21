const mongoose = require("mongoose");

const NoteSchema = new mongoose.Schema({
    _id: { type: String },
    userId: { type: String, index: true, required: true },
    date: { type: Date, index: true, required: true },
    content: { type: String, default: "" },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, index: true, default: () => new Date() },
    rev: { type: Number, index: true, default: 0 },
    deleted: { type: Boolean, default: false },
});

module.exports = mongoose.model("Note", NoteSchema);
