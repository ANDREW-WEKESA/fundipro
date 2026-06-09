import { getOwnedBusiness, getOwnedJob } from "./jobs.js";
import { jsonResponse, withCors } from "./utils.js";

export function calculateJobProfit(job, costs) {
  const revenue = roundMoney(Number(job.quote_amount || 0));
  const totalCosts = roundMoney(
    costs.reduce((sum, cost) => sum + Number(cost.amount || 0), 0)
  );
  const profit = roundMoney(revenue - totalCosts);
  const marginPercent = revenue > 0 ? roundMoney((profit / revenue) * 100) : 0;

  const breakdown = costs.reduce((acc, cost) => {
    const type = cost.cost_type;
    if (!acc[type]) {
      acc[type] = { cost_type: type, total: 0, items: [] };
    }
    acc[type].total = roundMoney(acc[type].total + Number(cost.amount || 0));
    acc[type].items.push({
      id: cost.id,
      description: cost.description,
      amount: Number(cost.amount),
    });
    return acc;
  }, {});

  return {
    job_id: job.id,
    title: job.title,
    status: job.status,
    revenue,
    total_costs: totalCosts,
    profit,
    margin_percent: marginPercent,
    is_profitable: profit >= 0,
    cost_breakdown: Object.values(breakdown),
  };
}

export function calculateBusinessProfit(jobsWithCosts) {
  const jobSummaries = jobsWithCosts.map(({ job, costs }) => calculateJobProfit(job, costs));

  const totals = jobSummaries.reduce(
    (acc, summary) => {
      acc.revenue += summary.revenue;
      acc.total_costs += summary.total_costs;
      acc.profit += summary.profit;
      acc.job_count += 1;
      if (summary.is_profitable) {
        acc.profitable_jobs += 1;
      }
      return acc;
    },
    {
      revenue: 0,
      total_costs: 0,
      profit: 0,
      job_count: 0,
      profitable_jobs: 0,
    }
  );

  totals.revenue = roundMoney(totals.revenue);
  totals.total_costs = roundMoney(totals.total_costs);
  totals.profit = roundMoney(totals.profit);
  totals.margin_percent =
    totals.revenue > 0 ? roundMoney((totals.profit / totals.revenue) * 100) : 0;
  totals.is_profitable = totals.profit >= 0;

  return {
    totals,
    jobs: jobSummaries,
  };
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

export async function handleJobProfit(request, env, user, jobId) {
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

  const summary = calculateJobProfit(job, costs.results);
  return withCors(jsonResponse({ summary }));
}

export async function handleBusinessProfit(request, env, user, businessId) {
  const business = await getOwnedBusiness(env, businessId, user.id);
  if (!business) {
    return withCors(jsonResponse({ error: "Business not found" }, 404));
  }

  const jobs = await env.DB.prepare(
    `SELECT id, business_id, customer_id, title, description, status, quote_amount, created_at, updated_at
     FROM jobs
     WHERE business_id = ?
     ORDER BY created_at DESC`
  )
    .bind(businessId)
    .all();

  const jobsWithCosts = [];
  for (const job of jobs.results) {
    const costs = await env.DB.prepare(
      `SELECT id, job_id, cost_type, description, amount, created_at
       FROM job_costs
       WHERE job_id = ?`
    )
      .bind(job.id)
      .all();

    jobsWithCosts.push({ job, costs: costs.results });
  }

  const report = calculateBusinessProfit(jobsWithCosts);
  return withCors(
    jsonResponse({
      business: {
        id: business.id,
        business_name: business.business_name,
      },
      report,
    })
  );
}
