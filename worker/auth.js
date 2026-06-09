import { hashPassword, jsonResponse, signJwt, verifyPassword, withCors } from "./utils.js";

function sanitizeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    created_at: user.created_at,
  };
}

function validateRegisterBody(body) {
  if (!body.full_name?.trim()) {
    return "full_name is required";
  }
  if (!body.password || body.password.length < 6) {
    return "password must be at least 6 characters";
  }
  if (!body.email?.trim() && !body.phone?.trim()) {
    return "email or phone is required";
  }
  return null;
}

export async function handleRegister(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return withCors(jsonResponse({ error: "Invalid JSON body" }, 400));
  }

  const validationError = validateRegisterBody(body);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  const fullName = body.full_name.trim();
  const email = body.email?.trim().toLowerCase() || null;
  const phone = body.phone?.trim() || null;
  const role = body.role === "admin" ? "admin" : "fundi";
  const passwordHash = await hashPassword(body.password);

  try {
    const result = await env.DB.prepare(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, ?)`
    )
      .bind(fullName, email, phone, passwordHash, role)
      .run();

    const user = {
      id: result.meta.last_row_id,
      full_name: fullName,
      email,
      phone,
      role,
      created_at: new Date().toISOString(),
    };

    const token = await signJwt({ sub: user.id, role: user.role }, env.JWT_SECRET);

    return withCors(
      jsonResponse(
        {
          message: "Registration successful",
          token,
          user: sanitizeUser(user),
        },
        201
      )
    );
  } catch (error) {
    if (String(error?.message || error).includes("UNIQUE")) {
      return withCors(jsonResponse({ error: "Email or phone already registered" }, 409));
    }
    console.error("Register error:", error);
    return withCors(jsonResponse({ error: "Registration failed" }, 500));
  }
}

export async function handleLogin(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return withCors(jsonResponse({ error: "Invalid JSON body" }, 400));
  }

  const identifier = body.email?.trim().toLowerCase() || body.phone?.trim();
  const password = body.password;

  if (!identifier || !password) {
    return withCors(jsonResponse({ error: "email or phone and password are required" }, 400));
  }

  const user = await env.DB.prepare(
    `SELECT id, full_name, email, phone, role, password_hash, created_at
     FROM users
     WHERE email = ? OR phone = ?`
  )
    .bind(identifier, identifier)
    .first();

  if (!user) {
    return withCors(jsonResponse({ error: "Invalid credentials" }, 401));
  }

  const passwordValid = await verifyPassword(password, user.password_hash);
  if (!passwordValid) {
    return withCors(jsonResponse({ error: "Invalid credentials" }, 401));
  }

  const token = await signJwt({ sub: user.id, role: user.role }, env.JWT_SECRET);

  return withCors(
    jsonResponse({
      message: "Login successful",
      token,
      user: sanitizeUser(user),
    })
  );
}
