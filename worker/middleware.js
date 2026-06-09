import { jsonResponse, verifyJwt, withCors } from "./utils.js";

export async function authenticate(request, env) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return {
      error: withCors(jsonResponse({ error: "Missing or invalid Authorization header" }, 401)),
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      error: withCors(jsonResponse({ error: "Missing token" }, 401)),
    };
  }

  let payload;
  try {
    payload = await verifyJwt(token, env.JWT_SECRET);
  } catch (error) {
    const message = error.message === "Token expired" ? "Token expired" : "Invalid token";
    return {
      error: withCors(jsonResponse({ error: message }, 401)),
    };
  }

  const user = await env.DB.prepare(
    `SELECT id, full_name, email, phone, role, created_at
     FROM users
     WHERE id = ?`
  )
    .bind(payload.sub)
    .first();

  if (!user) {
    return {
      error: withCors(jsonResponse({ error: "User not found" }, 401)),
    };
  }

  return { user, payload };
}

export function requireRole(user, allowedRoles) {
  if (!allowedRoles.includes(user.role)) {
    return withCors(jsonResponse({ error: "Forbidden" }, 403));
  }
  return null;
}
