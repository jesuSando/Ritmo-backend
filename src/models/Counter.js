const mongoose = require("mongoose");

const CounterSchema = new mongoose.Schema(
    {
        key: { type: String, unique: true },
        seq: { type: Number, default: 0 },
    }
);

CounterSchema.statics.nextRev = async function () {
    const doc = await this.findOneAndUpdate(
        { key: "global_rev" },
        { $inc: { seq: 1 } },
        { upsert: true, new: true }
    ).lean();
    return doc.seq;
};

module.exports = mongoose.model("Counter", CounterSchema);