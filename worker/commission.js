export const COMMISSION_RATE = 0.025;
export const COMMISSION_PERCENT = 2.5;

export function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

export function calculateCommission(saleAmount) {
  const amount = roundMoney(Number(saleAmount));
  const commission = roundMoney(amount * COMMISSION_RATE);
  const netAmount = roundMoney(amount - commission);

  return {
    sale_amount: amount,
    commission,
    net_amount: netAmount,
    commission_rate: COMMISSION_PERCENT,
  };
}

export function summarizeSales(sales) {
  const totals = sales.reduce(
    (acc, sale) => {
      acc.total_sales += Number(sale.sale_amount || 0);
      acc.total_commission += Number(sale.commission || 0);
      acc.net_earnings += Number(sale.net_amount || 0);
      acc.count += 1;
      return acc;
    },
    { total_sales: 0, total_commission: 0, net_earnings: 0, count: 0 }
  );

  totals.total_sales = roundMoney(totals.total_sales);
  totals.total_commission = roundMoney(totals.total_commission);
  totals.net_earnings = roundMoney(totals.net_earnings);
  totals.commission_rate = COMMISSION_PERCENT;

  return totals;
}
