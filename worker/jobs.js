import { jsonResponse, withCors } from "./utils.js";

const VALID_STATUSES = ["pending", "in_progress", "completed", "cancelled"];

export async function getOwnedBusiness(env, businessId, userId) {
  return env.DB.prepare(
    `SELECT id, user_id, business_name, category, location
     FROM businesses
     WHERE id = ? AND user_id = ?`
  )
    .bind(businessId, userId)
    .first();
}

export async function getOwnedJob(env, jobId, userId) {
  return env.DB.prepare(
    `SELECT j.id, j.business_id, j.customer_id, j.title, j.description,
            j.status, j.quote_amount, j.created_at, j.updated_at
     FROM jobs j
     INNER JOIN businesses b ON b.id = j.business_id
     WHERE j.id = ? AND b.user_id = ?`
  )
    .bind(jobId, userId)
    .first();
}

export async function getOwnedCost(env, costId, userId) {
  return env.DB.prepare(
    `SELECT c.id, c.job_id, c.cost_type, c.description, c.amount, c.created_at
     FROM job_costs c
     INNER JOIN jobs j ON j.id = c.job_id
     INNER JOIN businesses b ON b.id = j.business_id
     WHERE c.id = ? AND b.user_id = ?`
  )
    .bind(costId, userId)
    .first();
}

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validateJobBody(body, partial = false) {
  if (!body || typeof body !== "object") {
    return "Invalid JSON body";
  }

  if (!partial && !body.title?.trim()) {
    return "title is required";
  }

  if (body.title !== undefined && !body.title?.trim()) {
    return "title cannot be empty";
  }

  if (body.business_id !== undefined && !Number.isInteger(Number(body.business_id))) {
    return "business_id must be a valid integer";
  }

  if (body.quote_amount !== undefined && Number(body.quote_amount) < 0) {
    return "quote_amount cannot be negative";
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return `status must be one of: ${VALID_STATUSES.join(", ")}`;
  }

  return null;
}

export async function handleCreateJob(request, env, user) {
  const body = await parseJsonBody(request);
  const validationError = validateJobBody(body);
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

  if (body.customer_id) {
    const customer = await env.DB.prepare(
      `SELECT id FROM customers WHERE id = ? AND business_id = ?`
    )
      .bind(body.customer_id, businessId)
      .first();

    if (!customer) {
      return withCors(jsonResponse({ error: "Customer not found for this business" }, 404));
    }
  }

  const result = await env.DB.prepare(
    `INSERT INTO jobs (business_id, customer_id, title, description, status, quote_amount)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      businessId,
      body.customer_id ?? null,
      body.title.trim(),
      body.description?.trim() || null,
      body.status || "pending",
      Number(body.quote_amount ?? 0)
    )
    .run();

  const job = await env.DB.prepare(
    `SELECT id, business_id, customer_id, title, description, status, quote_amount, created_at, updated_at
     FROM jobs WHERE id = ?`
  )
    .bind(result.meta.last_row_id)
    .first();

  return withCors(jsonResponse({ message: "Job created", job }, 201));
}

export async function handleListJobs(request, env, user) {
  const url = new URL(request.url);
  const businessId = url.searchParams.get("business_id");

  let jobs;
  if (businessId) {
    const business = await getOwnedBusiness(env, Number(businessId), user.id);
    if (!business) {
      return withCors(jsonResponse({ error: "Business not found" }, 404));
    }

    jobs = await env.DB.prepare(
      `SELECT id, business_id, customer_id, title, description, status, quote_amount, created_at, updated_at
       FROM jobs
       WHERE business_id = ?
       ORDER BY created_at DESC`
    )
      .bind(Number(businessId))
      .all();
  } else {
    jobs = await env.DB.prepare(
      `SELECT j.id, j.business_id, j.customer_id, j.title, j.description, j.status,
              j.quote_amount, j.created_at, j.updated_at
       FROM jobs j
       INNER JOIN businesses b ON b.id = j.business_id
       WHERE b.user_id = ?
       ORDER BY j.created_at DESC`
    )
      .bind(user.id)
      .all();
  }

  return withCors(jsonResponse({ jobs: jobs.results }));
}

export async function handleGetJob(request, env, user, jobId) {
  const job = await getOwnedJob(env, jobId, user.id);
  if (!job) {
    return withCors(jsonResponse({ error: "Job not found" }, 404));
  }

  const costs = await env.DB.prepare(
    `SELECT id, job_id, cost_type, description, amount, created_at
     FROM job_costs
     WHERE job_id = ?
     ORDER BY created_at ASC`
  )
    .bind(jobId)
    .all();

  return withCors(
    jsonResponse({
      job,
      costs: costs.results,
    })
  );
}

export async function handleUpdateJob(request, env, user, jobId) {
  const existing = await getOwnedJob(env, jobId, user.id);
  if (!existing) {
    return withCors(jsonResponse({ error: "Job not found" }, 404));
  }

  const body = await parseJsonBody(request);
  const validationError = validateJobBody(body, true);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  if (body.customer_id !== undefined && body.customer_id !== null) {
    const customer = await env.DB.prepare(
      `SELECT id FROM customers WHERE id = ? AND business_id = ?`
    )
      .bind(body.customer_id, existing.business_id)
      .first();

    if (!customer) {
      return withCors(jsonResponse({ error: "Customer not found for this business" }, 404));
    }
  }

  const title = body.title !== undefined ? body.title.trim() : existing.title;
  const description =
    body.description !== undefined ? body.description?.trim() || null : existing.description;
  const status = body.status !== undefined ? body.status : existing.status;
  const quoteAmount =
    body.quote_amount !== undefined ? Number(body.quote_amount) : existing.quote_amount;
  const customerId =
    body.customer_id !== undefined ? body.customer_id : existing.customer_id;

  await env.DB.prepare(
    `UPDATE jobs
     SET title = ?, description = ?, status = ?, quote_amount = ?, customer_id = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  )
    .bind(title, description, status, quoteAmount, customerId, jobId)
    .run();

  const job = await getOwnedJob(env, jobId, user.id);
  return withCors(jsonResponse({ message: "Job updated", job }));
}
