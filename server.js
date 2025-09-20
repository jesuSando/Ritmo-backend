require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./src/config/db.js");

const routes = require("./src/routes/index.routes.js");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api", routes);

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI;

connectDB(MONGO_URI).then(() => {
    app.listen(PORT, () => {
        console.log(`server corriendo en http://localhost:${PORT}`)
    });
}).catch((e) => {
    console.error("No se pudo conectar a MongoDB", e);
    process.exit(1);
});
