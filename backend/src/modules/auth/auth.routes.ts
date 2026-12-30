import { Router } from "express";
import { registerSchema } from "./auth.schemas.ts";
import { RegistrationConflictError, register } from "./auth.service.ts";
import { env } from "../../config/env.ts";
import { loginSchema } from "./auth.schemas.ts";
import { createAccessToken } from "./auth.tokens.ts";
import { InvalidCredentialsError, authenticate } from "./auth.service.ts";
import { prisma } from "../../lib/prisma.ts";
import { requireAuth } from "./auth.middleware.ts";

const authRouter = Router();

authRouter.post("/register", async (request, response, next) => {
  const parsed = registerSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      message: "Invalid registration details.",
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  try {
    const result = await register(parsed.data);
    return response.status(201).json(result);
  } catch (error) {
    if (error instanceof RegistrationConflictError) {
      return response.status(409).json({ message: error.message });
    }

    return next(error);
  }
});

authRouter.post("/login", async (request, response, next) => {
  const parsed = loginSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({
      message: "Invalid login details.",
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  try {
    const result = await authenticate(parsed.data);
    const token = await createAccessToken(result.user.id);

    response.cookie("inventory_session", token, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api",
      maxAge: 15 * 60 * 1000,
    });

    return response.status(200).json(result);
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return response.status(401).json({ message: error.message });
    }

    return next(error);
  }
});

authRouter.get("/me", requireAuth, async (_request, response, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: response.locals.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        memberships: {
          select: {
            organizationId: true,
            role: true,
            organization: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return response.status(401).json({ message: "Session user not found." });
    }

    return response.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
});

export { authRouter };
