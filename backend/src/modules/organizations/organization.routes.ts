import { Router } from "express";
import { OrganizationRole } from "../../generated/prisma/client.ts";
import { prisma } from "../../lib/prisma.ts";
import { requireAuth } from "../auth/auth.middleware.ts";
import { requireOrganizationRole } from "../auth/organization.middleware.ts";

const organizationRouter = Router();

organizationRouter.get(
  "/:organizationId",
  requireAuth,
  requireOrganizationRole(
    OrganizationRole.ADMIN,
    OrganizationRole.MANAGER,
    OrganizationRole.STAFF,
  ),
  async (_request, response, next) => {
    try {
      const organization = await prisma.organization.findUnique({
        where: { id: response.locals.organizationId },
        select: {
          id: true,
          name: true,
          slug: true,
        },
      });

      if (!organization) {
        return response
          .status(404)
          .json({ message: "Organization not found." });
      }

      return response.status(200).json({
        organization,
        role: response.locals.organizationRole,
      });
    } catch (error) {
      return next(error);
    }
  },
);

export { organizationRouter };
