import { FastifyPluginAsync } from "fastify";
import { Type } from "@sinclair/typebox";
import { prisma } from "../infrastructure/prisma.js";
import { generateAccessToken, extractBearerToken, validateAccessToken } from "../lib/auth.js";
import { hashPassword, comparePassword } from "../lib/password.js";
import { AuthenticationError, UnauthorizedError } from "../lib/error.js";
import { getRedisClient } from "../infrastructure/redis.js";
import { rateLimit } from "../lib/rate-limit.js";

const LoginInputSchema = Type.Object({
  email: Type.String({ format: "email", minLength: 1 }),
  password: Type.String({ minLength: 8 }),
});

const LoginResponseSchema = Type.Object({
  accessToken: Type.String(),
  tokenType: Type.String(),
  expiresIn: Type.Number(),
  user: Type.Object({
    id: Type.String({ format: "uuid" }),
    email: Type.String(),
    status: Type.String(),
  }),
});

const RegisterInputSchema = Type.Object({
  email: Type.String({ format: "email", minLength: 1 }),
  password: Type.String({ minLength: 8 }),
});

const RegisterResponseSchema = Type.Object({
  id: Type.String({ format: "uuid" }),
  email: Type.String(),
  status: Type.String(),
  createdAt: Type.String({ format: "date-time" }),
});

const LogoutResponseSchema = Type.Object({
  success: Type.Boolean(),
  message: Type.String(),
});

const authRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/api/v1/auth/login",
    {
      schema: {
        body: LoginInputSchema,
        response: {
          200: LoginResponseSchema,
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          400: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          429: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
      },
      preHandler: async (request) => {
        await rateLimit(5, 60)(request as { ip: string; url: string });
      },
    },
    async (request, reply) => {
      const { email, password } = request.body as { email: string; password: string };

      const user = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          passwordHash: true,
          status: true,
        },
      });

      if (!user || !user.passwordHash) {
        throw new AuthenticationError("Invalid email or password");
      }

      const passwordValid = await comparePassword(password, user.passwordHash);
      if (!passwordValid) {
        throw new AuthenticationError("Invalid email or password");
      }

      if (user.status !== "ACTIVE") {
        throw new AuthenticationError("User account is not active");
      }

      const memberships = await prisma.organizationMembership.findMany({
        where: { userId: user.id, status: "ACTIVE" },
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      });

      const orgIds = memberships.map((m) => m.organizationId);
      const roleIds = memberships.map((m) => m.roleId);

      const tokenResult = await generateAccessToken(
        user.id,
        user.email,
        orgIds,
        roleIds
      );

      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      return reply.send({
        accessToken: tokenResult.token,
        tokenType: "Bearer",
        expiresIn: 15 * 60,
        user: {
          id: user.id,
          email: user.email,
          status: user.status,
        },
      });
    }
  );

  app.post(
    "/api/v1/auth/register",
    {
      schema: {
        body: RegisterInputSchema,
        response: {
          201: RegisterResponseSchema,
          409: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          400: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
          429: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
      },
      preHandler: async (request) => {
        await rateLimit(3, 60)(request as { ip: string; url: string });
      },
    },
    async (request, reply) => {
      const { email, password } = request.body as { email: string; password: string };

      const existing = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (existing) {
        throw new Error("User with this email already exists") as never;
      }

      const passwordHash = await hashPassword(password);

      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          status: "ACTIVE",
        },
        select: {
          id: true,
          email: true,
          status: true,
          createdAt: true,
        },
      });

      return reply.status(201).send(user);
    }
  );

  app.post(
    "/api/v1/auth/logout",
    {
      schema: {
        security: [{ bearerAuth: [] }],
        response: {
          200: LogoutResponseSchema,
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
      },
    },
    async (request, reply) => {
      const authorization = request.headers.authorization as string | undefined;
      const token = extractBearerToken(authorization);

      if (!token) {
        throw new AuthenticationError("Missing or invalid Authorization header");
      }

      const payload = await validateAccessToken(token);
      if (!payload) {
        throw new AuthenticationError("Invalid or expired token");
      }

      try {
        const redis = getRedisClient();
        const ttl = Math.max(payload.exp - Math.floor(Date.now() / 1000), 1);
        if (payload.jti) {
          await redis.setex(`revoked:${payload.jti}`, ttl, "1");
        }
      } catch {
        throw new AuthenticationError("Unable to revoke token. Please try again.");
      }

      return reply.send({
        success: true,
        message: "Logged out successfully",
      });
    }
  );

  app.get(
    "/api/v1/auth/me",
    {
      schema: {
        security: [{ bearerAuth: [] }],
        response: {
          200: Type.Object({
            user: Type.Object({
              id: Type.String({ format: "uuid" }),
              email: Type.String(),
              status: Type.String(),
            }),
            memberships: Type.Array(
              Type.Object({
                organizationId: Type.String({ format: "uuid" }),
                roleId: Type.String({ format: "uuid" }),
                roleName: Type.String(),
                clinicId: Type.Optional(Type.String({ format: "uuid" })),
                branchId: Type.Optional(Type.String({ format: "uuid" })),
                status: Type.String(),
              })
            ),
          }),
          401: Type.Object({
            error: Type.String(),
            message: Type.String(),
            statusCode: Type.Number(),
          }),
        },
      },
    },
    async (request, reply) => {
      const req = request as unknown as { user: { id: string } | null };
      if (!req.user) {
        throw new UnauthorizedError("Authentication required");
      }

      const memberships = await prisma.organizationMembership.findMany({
        where: { userId: req.user.id, status: "ACTIVE" },
        include: {
          role: {
            select: { name: true },
          },
        },
      });

      return reply.send({
        user: {
          id: req.user.id,
          email: (request as unknown as { user: { email: string } }).user.email,
          status: (request as unknown as { user: { status: string } }).user.status,
        },
        memberships: memberships.map((m) => ({
          organizationId: m.organizationId,
          roleId: m.roleId,
          roleName: m.role.name,
          clinicId: m.clinicId ?? undefined,
          branchId: m.branchId ?? undefined,
          status: m.status,
        })),
      });
    }
  );
};

export default authRoutes;
