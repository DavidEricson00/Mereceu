import express from "express";
import cors from "cors";
import router from "./routes/index.route.js";
import 'dotenv/config';

const app =  express();

app.use(cors());
app.use(express.json());
app.use("/", router);

const PORT = process.env.PORT;

app.listen(PORT, () => {
    console.log("Servidor rodando na porta ", PORT);
});