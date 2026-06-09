import { calculateCommission, summarizeSales } from "./commission.js";
import { getOwnedClient } from "./clients.js";
import { getOwnedBusiness } from "./jobs.js";
import { jsonResponse, withCors } from "./utils.js";

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function getOwnedSale(env, saleId, userId) {
  return env.DB.prepare(
    `SELECT s.id, s.business_id, s.customer_id, s.item_name, s.quantity,
            s.sale_amount, s.commission, s.net_amount, s.sale_date,
            c.customer_name, c.phone AS customer_phone
     FROM sales s
     INNER JOIN businesses b ON b.id = s.business_id
     LEFT JOIN customers c ON c.id = s.customer_id
     WHERE s.id = ? AND b.user_id = ?`
  )
    .bind(saleId, userId)
    .first();
}

function formatSale(sale) {
  return {
    id: sale.id,
    business_id: sale.business_id,
    customer_id: sale.customer_id,
    customer_name: sale.customer_name || null,
    item_name: sale.item_name,
    quantity: sale.quantity,
    sale_amount: Number(sale.sale_amount),
    commission: Number(sale.commission),
    net_amount: Number(sale.net_amount),
    commission_rate: 2.5,
    sale_date: sale.sale_date,
  };
}

function validateSaleBody(body, partial = false) {
  if (!body || typeof body !== "object") {
    return "Invalid JSON body";
  }

  if (!partial && !body.item_name?.trim()) {
    return "item_name is required";
  }

  if (body.item_name !== undefined && !body.item_name?.trim()) {
    return "item_name cannot be empty";
  }

  if (!partial && (body.sale_amount === undefined || Number(body.sale_amount) <= 0)) {
    return "sale_amount must be greater than 0";
  }

  if (body.sale_amount !== undefined && Number(body.sale_amount) <= 0) {
    return "sale_amount must be greater than 0";
  }

  if (body.quantity !== undefined && Number(body.quantity) < 1) {
    return "quantity must be at least 1";
  }

  if (body.business_id !== undefined && !Number.isInteger(Number(body.business_id))) {
    return "business_id must be a valid integer";
  }

  return null;
}

export async function handleCreateSale(request, env, user) {
  const body = await parseJsonBody(request);
  const validationError = validateSaleBody(body);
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
    const client = await getOwnedClient(env, body.customer_id, user.id);
    if (!client || client.business_id !== businessId) {
      return withCors(jsonResponse({ error: "Client not found for this business" }, 404));
    }
  }

  const { sale_amount, commission, net_amount } = calculateCommission(body.sale_amount);
  const quantity = Number(body.quantity ?? 1);

  const result = await env.DB.prepare(
    `INSERT INTO sales (business_id, customer_id, item_name, quantity, sale_amount, commission, net_amount)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      businessId,
      body.customer_id ?? null,
      body.item_name.trim(),
      quantity,
      sale_amount,
      commission,
      net_amount
    )
    .run();

  const sale = await getOwnedSale(env, result.meta.last_row_id, user.id);
  return withCors(
    jsonResponse(
      {
        message: "Sale recorded",
        sale: formatSale(sale),
      },
      201
    )
  );
}

export async function handleListSales(request, env, user) {
  const url = new URL(request.url);
  const businessId = url.searchParams.get("business_id");

  let sales;
  if (businessId) {
    const business = await getOwnedBusiness(env, Number(businessId), user.id);
    if (!business) {
      return withCors(jsonResponse({ error: "Business not found" }, 404));
    }

    sales = await env.DB.prepare(
      `SELECT s.id, s.business_id, s.customer_id, s.item_name, s.quantity,
              s.sale_amount, s.commission, s.net_amount, s.sale_date,
              c.customer_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       WHERE s.business_id = ?
       ORDER BY s.sale_date DESC`
    )
      .bind(Number(businessId))
      .all();
  } else {
    sales = await env.DB.prepare(
      `SELECT s.id, s.business_id, s.customer_id, s.item_name, s.quantity,
              s.sale_amount, s.commission, s.net_amount, s.sale_date,
              c.customer_name
       FROM sales s
       INNER JOIN businesses b ON b.id = s.business_id
       LEFT JOIN customers c ON c.id = s.customer_id
       WHERE b.user_id = ?
       ORDER BY s.sale_date DESC`
    )
      .bind(user.id)
      .all();
  }

  const formatted = sales.results.map(formatSale);
  const summary = summarizeSales(formatted);

  return withCors(
    jsonResponse({
      sales: formatted,
      summary,
    })
  );
}

export async function handleGetSale(request, env, user, saleId) {
  const sale = await getOwnedSale(env, saleId, user.id);
  if (!sale) {
    return withCors(jsonResponse({ error: "Sale not found" }, 404));
  }

  return withCors(jsonResponse({ sale: formatSale(sale) }));
}

export async function handleUpdateSale(request, env, user, saleId) {
  const existing = await getOwnedSale(env, saleId, user.id);
  if (!existing) {
    return withCors(jsonResponse({ error: "Sale not found" }, 404));
  }

  const body = await parseJsonBody(request);
  const validationError = validateSaleBody(body, true);
  if (validationError) {
    return withCors(jsonResponse({ error: validationError }, 400));
  }

  if (body.customer_id !== undefined && body.customer_id !== null) {
    const client = await getOwnedClient(env, body.customer_id, user.id);
    if (!client || client.business_id !== existing.business_id) {
      return withCors(jsonResponse({ error: "Client not found for this business" }, 404));
    }
  }

  const itemName = body.item_name !== undefined ? body.item_name.trim() : existing.item_name;
  const quantity = body.quantity !== undefined ? Number(body.quantity) : existing.quantity;
  const customerId =
    body.customer_id !== undefined ? body.customer_id : existing.customer_id;

  const saleAmount =
    body.sale_amount !== undefined ? Number(body.sale_amount) : Number(existing.sale_amount);
  const { commission, net_amount } = calculateCommission(saleAmount);

  await env.DB.prepare(
    `UPDATE sales
     SET customer_id = ?, item_name = ?, quantity = ?, sale_amount = ?, commission = ?, net_amount = ?
     WHERE id = ?`
  )
    .bind(customerId, itemName, quantity, saleAmount, commission, net_amount, saleId)
    .run();

  const sale = await getOwnedSale(env, saleId, user.id);
  return withCors(jsonResponse({ message: "Sale updated", sale: formatSale(sale) }));
}

export async function handleSalesSummary(request, env, user, businessId) {
  const business = await getOwnedBusiness(env, businessId, user.id);
  if (!business) {
    return withCors(jsonResponse({ error: "Business not found" }, 404));
  }

  const sales = await env.DB.prepare(
    `SELECT sale_amount, commission, net_amount
     FROM sales
     WHERE business_id = ?`
  )
    .bind(businessId)
    .all();

  const summary = summarizeSales(sales.results);

  return withCors(
    jsonResponse({
      business: {
        id: business.id,
        business_name: business.business_name,
      },
      summary,
    })
  );
}
