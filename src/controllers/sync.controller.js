const Counter = require("../models/Counter");
const Task = require("../models/Task");
const Note = require("../models/Note");
const Achievement = require("../models/Achievement");
const Tombstone = require("../models/Tombstone");


const TABLES = {
    tasks: Task,
    notes: Note,
    achievements: Achievement
};

const coerceDate = (v) => (v ? new Date(v) : undefined);


//validaciones
const validatePull = (data) => {
    const errors = [];

    if (data.sinceRev !== undefined) {
        if (typeof data.sinceRev !== 'number' || !Number.isInteger(data.sinceRev) || data.sinceRev < 0) {
            errors.push('sinceRev debe ser un número entero positivo');
        }
    }

    if (data.limit !== undefined) {
        if (typeof data.limit !== 'number' || !Number.isInteger(data.limit) || data.limit < 1 || data.limit > 2000) {
            errors.push('limit debe ser un número entero entre 1 y 2000');
        }
    }

    if (data.tables !== undefined) {
        if (!Array.isArray(data.tables)) {
            errors.push('tables debe ser un array');
        } else {
            const validTables = ['tasks', 'notes', 'achievements'];
            const invalidTables = data.tables.filter(table => !validTables.includes(table));
            if (invalidTables.length > 0) {
                errors.push(`Tablas inválidas: ${invalidTables.join(', ')}`);
            }
        }
    }

    return errors;
};

const validatePush = (data) => {
    const errors = [];

    if (!data.ops || !Array.isArray(data.ops) || data.ops.length === 0) {
        errors.push('ops debe ser un array con al menos una operación');
        return errors;
    }

    const validTables = ['tasks', 'notes', 'achievements'];
    const validTypes = ['upsert', 'delete'];

    data.ops.forEach((op, index) => {
        if (!op.table || !validTables.includes(op.table)) {
            errors.push(`Operación ${index}: tabla inválida '${op.table}'`);
        }

        if (!op.type || !validTypes.includes(op.type)) {
            errors.push(`Operación ${index}: tipo inválido '${op.type}'`);
        }

        if (op.type === 'upsert') {
            if (!op.row || typeof op.row !== 'object') {
                errors.push(`Operación ${index}: upsert requiere un objeto row`);
            } else if (!op.row._id || typeof op.row._id !== 'string') {
                errors.push(`Operación ${index}: upsert requiere row._id como string`);
            }
        }

        if (op.type === 'delete') {
            if (!op.id || typeof op.id !== 'string') {
                errors.push(`Operación ${index}: delete requiere id como string`);
            }
        }
    });

    return errors;
};


//funciones
exports.pull = async (req, res) => {
    try {
        console.log("Pull request body: ", req.body);

        const validationErrors = validatePull(req.body);

        if (validationErrors.length > 0) {
            return res.status(400).json({
                message: "Payload inválido.",
                details: validationErrors
            });
        }

        const { sinceRev = 0, limit = 500, tables } = req.body;

        const selected = tables?.length ? tables : Object.keys(TABLES);
        const changes = {};
        let maxRev = sinceRev;
        let hasMore = false;

        //upserts
        for (const t of tables) {
            const Model = TABLES[t];
            const docs = await Model.find({ rev: { $gt: sinceRev } })
                .sort({ rev: 1 })
                .limit(limit)
                .lean();

            if (docs.length === limit) hasMore = true;
            if (docs.length) maxRev = Math.max(maxRev, docs[docs.length - 1].rev);

            changes[t] = changes[t] || { upserts: [], deletes: [] };
            changes[t].upserts = docs;
        }

        //borrados
        const tombs = await Tombstone.find({ rev: { $gt: sinceRev } })
            .sort({ rev: 1 })
            .limit(limit)
            .lean();

        if (tombs.length === limit) hasMore = true;
        for (const r of tombs) {
            changes[r.table] = changes[r.table] || { upserts: [], deletes: [] };
            changes[r.table].deletes.push({ id: r.id, rev: r.rev, deletedAt: r.deletedAt });
            maxRev = Math.max(maxRev, r.rev);
        }

        return res.json({ changes, lastRev: maxRev, hasMore });

    } catch (error) {
        console.error("Error in pull:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};


exports.push = async (req, res) => {
    try {
        console.log("Push request body:", req.body);

        // Validación manual
        const validationErrors = validatePush(req.body);
        if (validationErrors.length > 0) {
            return res.status(400).json({
                message: "Payload inválido",
                details: validationErrors
            });
        }

        const { ops } = req.body;
        const results = [];

        for (const op of ops) {
            const Model = TABLES[op.table];
            if (!Model) {
                results.push({ applied: false, reason: "Tabla Inválida" });
                continue;
            }

            if (op.type === "upsert") {
                const row = op.row;
                const id = row?._id;
                if (!id) {
                    results.push({ applied: false, reason: "row._id es requerido" });
                    continue;
                }

                const serverNow = new Date();
                if (row.date) row.date = coerceDate(row.date);
                if (row.createdAt) row.createdAt = coerceDate(row.createdAt);
                if (row.updatedAt) row.updatedAt = coerceDate(row.updatedAt);

                const existing = await Model.findById(id).lean();

                if (existing?.updatedAt && row.updatedAt && new Date(existing.updatedAt) > new Date(row.updatedAt)) {
                    results.push({ id, applied: false, reason: "LWW: versión servidor más reciente" });
                    continue;
                }

                const rev = await Counter.nextRev();
                const doc = {
                    ...row,
                    updatedAt: serverNow,
                    rev,
                    deleted: false,
                };
                if (!existing) doc.createdAt = serverNow;

                await Model.updateOne({ _id: id }, { $set: doc }, { upsert: true }).exec();
                results.push({ id, applied: true, newRev: rev });

            } else if (op.type === "delete") {
                const id = op.id;
                if (!id) {
                    results.push({ applied: false, reason: "id requerido para delete" });
                    continue;
                }

                const rev = await Counter.nextRev();
                await Model.updateOne(
                    { _id: id },
                    { $set: { deleted: true, rev, updatedAt: new Date() } }
                ).exec();

                await Tombstone.updateOne(
                    { table: op.table, id },
                    { $set: { table: op.table, id, rev, deletedAt: new Date() } },
                    { upsert: true }
                ).exec();

                results.push({ id, applied: true, newRev: rev });
            }
        }

        const last = results.filter(r => r.newRev).map(r => r.newRev);
        const lastRev = last.length ? Math.max(...last) : (await Counter.findOne({ key: "global_rev" }).lean())?.seq || 0;

        return res.json({ results, lastRev });

    } catch (error) {
        console.error("Error in push:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};