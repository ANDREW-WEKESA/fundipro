import { getOwnedBusiness } from "./jobs.js";
import { jsonResponse, withCors } from "./utils.js";

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validateBusinessBody(body, partial = false) {
  if (!body || typeof body !== "object") {
    return "Invalid JSON body";
  }

  if (!partial && !body.business_name?.trim()) {
    return "business_name is required";
  }

  if (!partial && !body.category?.trim()) {
    return "category is required";
  }

  if (body.business_name !== undefined && !body.business_name?.trim()) {
    return "business_name cannot be empty";
  }

  if (body.category !== undefined && !body.category?.trim()) {
    return "category cannot be empty";
  }

  return null;
}

export async function handleCreateBusiness(request, env, user) {
  const body = await parseJsonBody(request);
  const validationError = validateBusinessBody(body);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  const result = await env.DB.prepare(
    `INSERT INTO businesses (user_id, business_name, category, location)
     VALUES (?, ?, ?, ?)`
  )
    .bind(
      user.id,
      body.business_name.trim(),
      body.category.trim(),
      body.location?.trim() || null
    )
    .run();

  const business = await env.DB.prepare(
    `SELECT id, user_id, business_name, category, location, created_at
     FROM businesses WHERE id = ?`
  )
    .bind(result.meta.last_row_id)
    .first();

  await env.DB.prepare(
    `INSERT INTO subscriptions (business_id, amount, status) VALUES (?, 500, 'pending')`
  )
    .bind(business.id)
    .run();

  return withCors(jsonResponse({ message: "Business created", business }, 201));
}

export async function handleListBusinesses(request, env, user) {
  const businesses = await env.DB.prepare(
    `SELECT id, user_id, business_name, category, location, created_at
     FROM businesses
     WHERE user_id = ?
     ORDER BY created_at DESC`
  )
    .bind(user.id)
    .all();

  return withCors(jsonResponse({ businesses: businesses.results }));
}

export async function handleGetBusiness(request, env, user, businessId) {
  const business = await getOwnedBusiness(env, businessId, user.id);
  if (!business) {
    return withCors(jsonResponse({ error: "Business not found" }, 404));
  }

  const subscription = await env.DB.prepare(
    `SELECT id, amount, status, paid_at FROM subscriptions WHERE business_id = ? ORDER BY id DESC LIMIT 1`
  )
    .bind(businessId)
    .first();

  return withCors(jsonResponse({ business, subscription }));
}

export async function handleUpdateBusiness(request, env, user, businessId) {
  const existing = await getOwnedBusiness(env, businessId, user.id);
  if (!existing) {
    return withCors(jsonResponse({ error: "Business not found" }, 404));
  }

  const body = await parseJsonBody(request);
  const validationError = validateBusinessBody(body, true);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  const businessName =
    body.business_name !== undefined ? body.business_name.trim() : existing.business_name;
  const category = body.category !== undefined ? body.category.trim() : existing.category;
  const location = body.location !== undefined ? body.location?.trim() || null : existing.location;

  await env.DB.prepare(
    `UPDATE businesses SET business_name = ?, category = ?, location = ? WHERE id = ?`
  )
    .bind(businessName, category, location, businessId)
    .run();

  const business = await getOwnedBusiness(env, businessId, user.id);
  return withCors(jsonResponse({ message: "Business updated", business }));
}
