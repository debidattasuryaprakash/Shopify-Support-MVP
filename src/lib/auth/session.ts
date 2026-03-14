import { cookies } from "next/headers";
import { OrganizationRole } from "@prisma/client";

import { getDemoSessionUser, getDemoUserByEmail } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { createSessionToken, hashPassword, hashToken, verifyPassword } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 14;

export async function createUserSession(params: { userId: string; activeOrganizationId?: string | null }) {
  if (env.DEMO_MODE) {
    const cookieStore = await cookies();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    cookieStore.set(
      env.SESSION_COOKIE_NAME,
      JSON.stringify({
        userId: params.userId,
        activeOrganizationId: params.activeOrganizationId ?? null
      }),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        expires: expiresAt
      }
    );
    return;
  }

  const token = createSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      userId: params.userId,
      activeOrganizationId: params.activeOrganizationId ?? null,
      tokenHash,
      expiresAt
    }
  });

  const cookieStore = await cookies();
  cookieStore.set(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });
}

export async function clearUserSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(env.SESSION_COOKIE_NAME)?.value;

  if (env.DEMO_MODE) {
    cookieStore.delete(env.SESSION_COOKIE_NAME);
    return;
  }

  if (token) {
    await prisma.session.deleteMany({
      where: {
        tokenHash: hashToken(token)
      }
    });
  }

  cookieStore.delete(env.SESSION_COOKIE_NAME);
}

export async function getCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(env.SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  if (env.DEMO_MODE) {
    try {
      const parsed = JSON.parse(token) as { userId: string; activeOrganizationId?: string | null };
      return {
        id: "demo-session",
        userId: parsed.userId,
        activeOrganizationId: parsed.activeOrganizationId ?? null,
        expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
        user: getDemoSessionUser(parsed.userId)
      };
    } catch {
      cookieStore.delete(env.SESSION_COOKIE_NAME);
      return null;
    }
  }

  const session = await prisma.session.findUnique({
    where: {
      tokenHash: hashToken(token)
    },
    include: {
      user: {
        include: {
          memberships: {
            include: {
              organization: true
            },
            orderBy: {
              createdAt: "asc"
            }
          }
        }
      },
      activeOrganization: true
    }
  });

  if (!session || session.expiresAt < new Date()) {
    cookieStore.delete(env.SESSION_COOKIE_NAME);

    if (session) {
      await prisma.session.delete({
        where: {
          id: session.id
        }
      });
    }

    return null;
  }

  return session;
}

export async function requireSession() {
  const session = await getCurrentSession();

  if (!session) {
    throw new AppError("Authentication required.", 401, "UNAUTHORIZED");
  }

  return session;
}

export async function authenticateWithPassword(email: string, password: string) {
  if (env.DEMO_MODE) {
    const user = getDemoUserByEmail(email);

    if (!user || password !== "DemoPass123!") {
      throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
    }

    return getDemoSessionUser(user.id);
  }

  const user = await prisma.user.findUnique({
    where: {
      email: email.toLowerCase()
    },
    include: {
      memberships: {
        include: {
          organization: true
        },
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  });

  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }

  return user;
}

export async function registerUserWithOrganization(params: {
  email: string;
  password: string;
  name: string;
  organizationName: string;
}) {
  if (env.DEMO_MODE) {
    return {
      user: {
        id: "demo-user-owner",
        email: params.email.toLowerCase(),
        name: params.name
      },
      organization: {
        id: "demo-org-1",
        name: params.organizationName,
        slug: "demo-workspace"
      }
    };
  }

  const email = params.email.toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    throw new AppError("An account already exists for this email.", 409, "ACCOUNT_EXISTS");
  }

  const slugBase = params.organizationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  const slug = `${slugBase || "workspace"}-${Math.random().toString(36).slice(2, 8)}`;

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        name: params.name,
        passwordHash: hashPassword(params.password)
      }
    });

    const organization = await tx.organization.create({
      data: {
        name: params.organizationName,
        slug
      }
    });

    await tx.organizationMembership.create({
      data: {
        userId: user.id,
        organizationId: organization.id,
        role: OrganizationRole.OWNER
      }
    });

    await tx.organizationSettings.create({
      data: {
        organizationId: organization.id,
        supportBrandName: params.organizationName
      }
    });

    return { user, organization };
  });

  return result;
}
