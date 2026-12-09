import { randomUUID } from "node:crypto";
import signature from "cookie-signature";
import app from "../../app.js";

export async function authenticatedCookie(user) {
  const sessionId = randomUUID();

  const sessionData = {
    cookie: {
      originalMaxAge: 3600000,
      expires: new Date(Date.now() + 3600000),
      httpOnly: true,
      path: "/"
    },
    user
  };

  const store = app.locals.sessionStore;

  await new Promise((resolve, reject) => {
    store.set(sessionId, sessionData, error => {
      if (error) reject(error);
      else resolve();
    });
  });

  const signedSession = signature.sign(
    sessionId,
    process.env.SESSION_SECRET
  );

  return `connect.sid=${encodeURIComponent(`s:${signedSession}`)}`;
}

export const adminUser = {
  role: "admin",
  email: "admin@test.com"
};

export const customerUser = {
  role: "customer",
  email: "customer@test.com"
};