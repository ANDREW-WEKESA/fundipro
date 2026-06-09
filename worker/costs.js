import { getOwnedJob, getOwnedCost } from "./jobs.js";
import { jsonResponse, withCors } from "./utils.js";

const VALID_COST_TYPES = ["material", "labor", "transport", "other"];

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validateCostBody(body) {
  if (!body || typeof body !== "object") {
    return "Invalid JSON body";
  }

  if (!body.cost_type?.trim()) {
    return "cost_type is required";
  }

  if (!VALID_COST_TYPES.includes(body.cost_type)) {
    return `cost_type must be one of: ${VALID_COST_TYPES.join(", ")}`;
  }

  if (body.amount === undefined || body.amount === null || Number(body.amount) <= 0) {
    return "amount must be greater than 0";
  }

  return null;
}

export async function handleAddCost(request, env, user, jobId) {
  const job = await getOwnedJob(env, jobId, user.id);
  if (!job) {
    return withCors(jsonResponse({ error: "Job not found" }, 404));
  }

  const body = await parseJsonBody(request);
  const validationError = validateCostBody(body);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  const result = await env.DB.prepare(
    `INSERT INTO job_costs (job_id, cost_type, description, amount)
     VALUES (?, ?, ?, ?)`
  )
    .bind(jobId, body.cost_type, body.description?.trim() || null, Number(body.amount))
    .run();

  const cost = await env.DB.prepare(
    `SELECT id, job_id, cost_type, description, amount, created_at
     FROM job_costs WHERE id = ?`
  )
    .bind(result.meta.last_row_id)
    .first();

  return withCors(jsonResponse({ message: "Cost added", cost }, 201));
}

export async function handleListCosts(request, env, user, jobId) {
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

  return withCors(jsonResponse({ job_id: jobId, costs: costs.results }));
}

export async function handleUpdateCost(request, env, user, costId) {
  const existing = await getOwnedCost(env, costId, user.id);
  if (!existing) {
    return withCors(jsonResponse({ error: "Cost not found" }, 404));
  }

  const body = await parseJsonBody(request);
  if (!body || typeof body !== "object") {
    return withCors(jsonResponse({ error: "Invalid JSON body" }, 400));
  }

  if (body.cost_type !== undefined && !VALID_COST_TYPES.includes(body.cost_type)) {
    return withCors(
      jsonResponse({ error: `cost_type must be one of: ${VALID_COST_TYPES.join(", ")}` }, 400)
    );
  }

  if (body.amount !== undefined && Number(body.amount) <= 0) {
    return withCors(jsonResponse({ error: "amount must be greater than 0" }, 400));
  }

  const costType = body.cost_type !== undefined ? body.cost_type : existing.cost_type;
  const description =
    body.description !== undefined ? body.description?.trim() || null : existing.description;
  const amount = body.amount !== undefined ? Number(body.amount) : existing.amount;

  await env.DB.prepare(
    `UPDATE job_costs
     SET cost_type = ?, description = ?, amount = ?
     WHERE id = ?`
  )
    .bind(costType, description, amount, costId)
    .run();

  const cost = await getOwnedCost(env, costId, user.id);
  return withCors(jsonResponse({ message: "Cost updated", cost }));
}

export async function handleDeleteCost(request, env, user, costId) {
  const existing = await getOwnedCost(env, costId, user.id);
  if (!existing) {
    return withCors(jsonResponse({ error: "Cost not found" }, 404));
  }

  await env.DB.prepare(`DELETE FROM job_costs WHERE id = ?`).bind(costId).run();
  return withCors(jsonResponse({ message: "Cost deleted", cost_id: costId }));
}
