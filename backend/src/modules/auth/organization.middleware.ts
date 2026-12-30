import type { RequestHandler } from "express";
import { z } from "zod";
import { OrganizationRole } from "../../generated/prisma/client.ts";
import { prisma } from "../../lib/prisma.ts";

export function requireOrganizationRole(
  ...allowedRoles: OrganizationRole[]
): RequestHandler {
  return async (request, response, next) => {
    const userId: unknown = response.locals.userId;
    const organizationId = request.params.organizationId;

    if (typeof userId !== "string") {
      return response.status(401).json({ message: "Authentication required." });
    }

    if (
      typeof organizationId !== "string" ||
      !z.uuid().safeParse(organizationId).success
    ) {
      return response.status(400).json({ message: "Invalid organization ID." });
    }

    try {
      const membership = await prisma.membership.findUnique({
        where: {
          organizationId_userId: {
            organizationId,
            userId,
          },
        },
        select: { role: true },
      });

      if (!membership) {
        return response
          .status(404)
          .json({ message: "Organization not found." });
      }

      if (!allowedRoles.includes(membership.role)) {
        return response
          .status(403)
          .json({ message: "Insufficient permissions." });
      }

      response.locals.organizationId = organizationId;
      response.locals.organizationRole = membership.role;

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
