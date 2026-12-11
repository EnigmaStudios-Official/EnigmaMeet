import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";
import { hashPassword, hashSessionToken, verifyPassword } from "@/lib/auth-crypto";
import { getDatabaseErrorCode, getErrorName } from "@/lib/auth-errors";

const sessionCookie = "enigmeet_session";
const sessionDuration = 30 * 24 * 60 * 60 * 1000;
type Account = { id: string; name: string; email: string };
type CurrentAccount = Account & { avatarUrl: string | null };

export function getPublicAvatarUrl(id: string, storedAvatar: string | null) {
  if (!storedAvatar) return null;
  const version = createHash("sha256").update(storedAvatar).digest("hex").slice(0, 12);
  return `/api/users/${encodeURIComponent(id)}/avatar?v=${version}`;
}

async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionDuration);
  await getDb().insert(sessions).values({
    id: randomUUID(),
    tokenHash: hashSessionToken(token),
    userId,
    expiresAt,
  });
  const cookieStore = await cookies();
  cookieStore.set(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function registerAccount(name: string, email: string, password: string): Promise<Account> {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
  if (existing) throw new Error("ACCOUNT_EXISTS");

  const id = randomUUID();
  const passwordHash = await hashPassword(password);
  const [account] = await db.insert(users).values({ id, name: name.trim(), email: normalizedEmail, passwordHash })
    .returning({ id: users.id, name: users.name, email: users.email });
  try {
    await startSession(account.id);
  } catch (error) {
    try {
      await db.delete(users).where(eq(users.id, account.id));
    } catch (cleanupError) {
      console.error("[auth.register] Could not remove incomplete account", {
        errorName: getErrorName(cleanupError),
        databaseCode: getDatabaseErrorCode(cleanupError) ?? "unavailable",
      });
    }
    throw error;
  }
  return account;
}

export async function loginAccount(email: string, password: string): Promise<Account | null> {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const [account] = await db.select({ id: users.id, name: users.name, email: users.email, passwordHash: users.passwordHash })
    .from(users).where(eq(users.email, normalizedEmail)).limit(1);
  if (!account?.passwordHash || !(await verifyPassword(password, account.passwordHash))) return null;
  await startSession(account.id);
  return { id: account.id, name: account.name, email: account.email };
}

export async function updateAccount(
  id: string,
  profile: { name: string; email: string; currentPassword?: string; newPassword?: string },
): Promise<CurrentAccount> {
  const db = getDb();
  const [account] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, id)).limit(1);
  if (!account) throw new Error("ACCOUNT_NOT_FOUND");

  const values: { name: string; email: string; passwordHash?: string } = {
    name: profile.name,
    email: profile.email,
  };
  if (profile.newPassword) {
    if (!account.passwordHash || !profile.currentPassword || !(await verifyPassword(profile.currentPassword, account.passwordHash))) {
      throw new Error("CURRENT_PASSWORD_INVALID");
    }
    values.passwordHash = await hashPassword(profile.newPassword);
  }

  const [updated] = await db.update(users).set(values).where(eq(users.id, id))
    .returning({ id: users.id, name: users.name, email: users.email, avatarUrl: users.avatarUrl });
  return { ...updated, avatarUrl: getPublicAvatarUrl(updated.id, updated.avatarUrl) };
}

export async function getCurrentAccount(): Promise<CurrentAccount | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  if (!token) return null;

  const [result] = await getDb().select({ id: users.id, name: users.name, email: users.email, avatarUrl: users.avatarUrl })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, hashSessionToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return result ? { ...result, avatarUrl: getPublicAvatarUrl(result.id, result.avatarUrl) } : null;
}

export async function endCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  try {
    if (token) {
      await getDb().delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(token)));
    }
  } finally {
    cookieStore.delete(sessionCookie);
  }
}