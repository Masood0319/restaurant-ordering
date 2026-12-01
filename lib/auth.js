import { cache } from "react";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { connectDB } from "./mongodb.js";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "./jwt.js";
import { ApiError } from "./api.js";
import User from "../models/User.js";

const BCRYPT_ROUNDS = 12;

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password, hash) {
  if (!hash) return Promise.resolve(false);
  return bcrypt.compare(password, hash);
}

export async function setSessionCookie(user) {
  const token = await signSessionToken({
    userId: user._id || user.id,
    role: user.role,
    tokenVersion: user.tokenVersion ?? 0,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Resolve the signed-in user from the HTTP-only cookie.
 * Verifies the token signature, re-reads the user (so deactivation takes effect
 * immediately) and checks the token version (password resets revoke sessions).
 */
export const getSession = cache(async () => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload?.sub) return null;

  await connectDB();
  const user = await User.findById(payload.sub)
    .select("fullName email role phone profileImage isActive mustChangePassword tokenVersion address preferences")
    .lean();

  if (!user || !user.isActive) return null;
  if ((user.tokenVersion ?? 0) !== Number(payload.tv ?? 0)) return null;

  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    profileImage: user.profileImage || "",
    address: user.address || {},
    preferences: user.preferences || {},
    mustChangePassword: Boolean(user.mustChangePassword),
  };
});

export async function requireUser(roles = []) {
  const user = await getSession();
  if (!user) throw new ApiError(401, "Please sign in to continue.");
  if (roles.length && !roles.includes(user.role)) {
    throw new ApiError(403, "You do not have permission to perform this action.");
  }
  return user;
}

export function isStaffOrAdmin(user) {
  return user?.role === "admin" || user?.role === "staff";
}
