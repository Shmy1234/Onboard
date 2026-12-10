import { createServer } from "node:http";
import { route } from "./routes/notes.js";

const port = Number(process.env.PORT ?? 3000);
createServer(route).listen(port);
