import fp from "fastify-plugin";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { config } from "../config.js";

export type UserRole = "talent" | "recruiter" | "admin";

export interface AuthenticatedUser {
  sub: string;
  email?: string;
  role: UserRole;
}

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthenticatedUser;
  }

  interface FastifyInstance {
    requireAuth: (request: import("fastify").FastifyRequest) => Promise<void>;
    requireRole: (allowed: UserRole[]) => import("fastify").preHandlerHookHandler;
  }
}

export default fp(async (fastify) => {
  const verifier = CognitoJwtVerifier.create({
    userPoolId: config.COGNITO_USER_POOL_ID,
    tokenUse: "access",
    clientId: config.COGNITO_CLIENT_ID,
  });

  fastify.decorate("requireAuth", async (request) => {
    if (config.LOCAL_AUTH_BYPASS && config.NODE_ENV !== "production") {
      const roleHeader = request.headers["x-dev-role"];
      const subHeader = request.headers["x-dev-sub"];
      const emailHeader = request.headers["x-dev-email"];
      const role =
        roleHeader === "talent" || roleHeader === "recruiter" || roleHeader === "admin" ? roleHeader : "talent";
      request.authUser = {
        sub: typeof subHeader === "string" && subHeader.length > 0 ? subHeader : "dev-user-sub",
        email: typeof emailHeader === "string" ? emailHeader : "dev@imfired.local",
        role,
      };
      return;
    }

    const authorization = request.headers.authorization;
    if (!authorization?.startsWith("Bearer ")) {
      throw fastify.httpErrors.unauthorized("Missing bearer token");
    }

    const token = authorization.slice("Bearer ".length);
    const payload = await verifier.verify(token);
    const roleClaim = payload["custom:role"];
    const role = roleClaim === "talent" || roleClaim === "recruiter" || roleClaim === "admin" ? roleClaim : undefined;

    if (!role) {
      throw fastify.httpErrors.forbidden("Invalid role claim");
    }

    request.authUser = {
      sub: payload.sub,
      email: typeof payload.email === "string" ? payload.email : undefined,
      role,
    };
  });

  fastify.decorate("requireRole", (allowed) => {
    return async (request, reply) => {
      if (!request.authUser) {
        await fastify.requireAuth(request);
      }

      if (!request.authUser || !allowed.includes(request.authUser.role)) {
        return reply.code(403).send({ message: "Forbidden" });
      }
    };
  });
});
