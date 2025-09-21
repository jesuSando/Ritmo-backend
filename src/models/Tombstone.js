const mongoose = require("mongoose");

const TombstoneSchema = new mongoose.Schema({
    table: { type: String, index: true, required: true },
    id: { type: String, index: true, required: true },      // _id del documento borrado
    rev: { type: Number, index: true, required: true },
    deletedAt: { type: Date, default: () => new Date() },
});

TombstoneSchema.index({ table: 1, id: 1 }, { unique: true });

module.exports = mongoose.model("Tombstone", TombstoneSchema);
