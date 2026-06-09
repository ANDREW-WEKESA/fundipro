import { getOwnedBusiness } from "./jobs.js";
import { jsonResponse, withCors } from "./utils.js";

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function getOwnedClient(env, clientId, userId) {
  return env.DB.prepare(
    `SELECT c.id, c.business_id, c.customer_name, c.phone, c.created_at
     FROM customers c
     INNER JOIN businesses b ON b.id = c.business_id
     WHERE c.id = ? AND b.user_id = ?`
  )
    .bind(clientId, userId)
    .first();
}

function validateClientBody(body, partial = false) {
  if (!body || typeof body !== "object") {
    return "Invalid JSON body";
  }

  if (!partial && !body.customer_name?.trim()) {
    return "customer_name is required";
  }

  if (body.customer_name !== undefined && !body.customer_name?.trim()) {
    return "customer_name cannot be empty";
  }

  if (body.business_id !== undefined && !Number.isInteger(Number(body.business_id))) {
    return "business_id must be a valid integer";
  }

  return null;
}

export async function handleCreateClient(request, env, user) {
  const body = await parseJsonBody(request);
  const validationError = validateClientBody(body);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  const businessId = Number(body.business_id);
  if (!businessId) {
    return withCors(jsonResponse({ error: "business_id is required" }, 400));
  }

  const business = await getOwnedBusiness(env, businessId, user.id);
  if (!business) {
    return withCors(jsonResponse({ error: "Business not found" }, 404));
  }

  const result = await env.DB.prepare(
    `INSERT INTO customers (business_id, customer_name, phone)
     VALUES (?, ?, ?)`
  )
    .bind(businessId, body.customer_name.trim(), body.phone?.trim() || null)
    .run();

  const client = await env.DB.prepare(
    `SELECT id, business_id, customer_name, phone, created_at
     FROM customers WHERE id = ?`
  )
    .bind(result.meta.last_row_id)
    .first();

  return withCors(jsonResponse({ message: "Client created", client }, 201));
}

export async function handleListClients(request, env, user) {
  const url = new URL(request.url);
  const businessId = url.searchParams.get("business_id");

  let clients;
  if (businessId) {
    const business = await getOwnedBusiness(env, Number(businessId), user.id);
    if (!business) {
      return withCors(jsonResponse({ error: "Business not found" }, 404));
    }

    clients = await env.DB.prepare(
      `SELECT id, business_id, customer_name, phone, created_at
       FROM customers
       WHERE business_id = ?
       ORDER BY created_at DESC`
    )
      .bind(Number(businessId))
      .all();
  } else {
    clients = await env.DB.prepare(
      `SELECT c.id, c.business_id, c.customer_name, c.phone, c.created_at
       FROM customers c
       INNER JOIN businesses b ON b.id = c.business_id
       WHERE b.user_id = ?
       ORDER BY c.created_at DESC`
    )
      .bind(user.id)
      .all();
  }

  return withCors(jsonResponse({ clients: clients.results }));
}

export async function handleGetClient(request, env, user, clientId) {
  const client = await getOwnedClient(env, clientId, user.id);
  if (!client) {
    return withCors(jsonResponse({ error: "Client not found" }, 404));
  }

  const sales = await env.DB.prepare(
    `SELECT id, item_name, quantity, sale_amount, commission, net_amount, sale_date
     FROM sales
     WHERE customer_id = ?
     ORDER BY sale_date DESC`
  )
    .bind(clientId)
    .all();

  return withCors(
    jsonResponse({
      client,
      sales: sales.results,
    })
  );
}

export async function handleUpdateClient(request, env, user, clientId) {
  const existing = await getOwnedClient(env, clientId, user.id);
  if (!existing) {
    return withCors(jsonResponse({ error: "Client not found" }, 404));
  }

  const body = await parseJsonBody(request);
  const validationError = validateClientBody(body, true);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  const customerName =
    body.customer_name !== undefined ? body.customer_name.trim() : existing.customer_name;
  const phone = body.phone !== undefined ? body.phone?.trim() || null : existing.phone;

  await env.DB.prepare(
    `UPDATE customers SET customer_name = ?, phone = ? WHERE id = ?`
  )
    .bind(customerName, phone, clientId)
    .run();

  const client = await getOwnedClient(env, clientId, user.id);
  return withCors(jsonResponse({ message: "Client updated", client }));
}

export async function handleDeleteClient(request, env, user, clientId) {
  const existing = await getOwnedClient(env, clientId, user.id);
  if (!existing) {
    return withCors(jsonResponse({ error: "Client not found" }, 404));
  }

  await env.DB.prepare(`DELETE FROM customers WHERE id = ?`).bind(clientId).run();
  return withCors(jsonResponse({ message: "Client deleted", client_id: clientId }));
}
