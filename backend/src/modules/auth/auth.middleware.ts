import type { RequestHandler } from "express";
import { errors, jwtVerify } from "jose";
import { env } from "../../config/env.ts";

const jwtKey = new TextEncoder().encode(env.JWT_SECRET);

export const requireAuth: RequestHandler = async (request, response, next) => {
  const token: unknown = request.cookies?.inventory_session;

  if (typeof token !== "string" || token.length === 0) {
    return response.status(401).json({ message: "Authentication required." });
  }

  try {
    const { payload } = await jwtVerify(token, jwtKey, {
      algorithms: ["HS256"],
    });

    if (typeof payload.sub !== "string") {
      return response.status(401).json({ message: "Invalid session." });
    }

    response.locals.userId = payload.sub;
    return next();
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return response
        .status(401)
        .json({ message: "Invalid or expired session." });
    }

    return next(error);
  }
};
