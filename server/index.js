import dotenv from "dotenv";
import connectDB from "./src/db/index.js";
import { app } from "./src/app.js";

const environment = process.env.NODE_ENV || "development";
dotenv.config({
    path: `./.env.${environment}`
});

const PORT = process.env.BACKEND_PORT || 3000;

connectDB()
    .then(() => {
        app.listen(PORT, () =>
            console.log(`Server running on http://localhost:${PORT} in ${environment} mode`)
        );
    })
    .catch((error) => {
        console.log(`mongodb connection error : ${error}`);
        process.exit(1);
    });
