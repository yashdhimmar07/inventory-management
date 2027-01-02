import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { env } from "./config/env.ts";
import { authRouter } from "./modules/auth/auth.routes.ts";
import { organizationRouter } from "./modules/organizations/organization.routes.ts";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));

app.use("/api/auth", authRouter);
app.use("/api/organizations", organizationRouter);

app.get("/api/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

export { app };
