import { useMemo } from 'react';
import { Download } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { Bill, PaymentMethod, PhoneDevice } from '../types/dukaan';
import { devicesToCsv, downloadFile, formatINR } from '../utils/imei';

interface Props {
  devices: PhoneDevice[];
  bills: Bill[];
  t: Translations;
}

export function ReportsView({ devices, bills, t }: Props) {
  const activeDevices = devices.filter((d) => d.status !== 'archived');
  const available = devices.filter((d) => d.status === 'available');
  const sold = devices.filter((d) => d.status === 'sold');

  const inventoryPurchaseValue = available.reduce((s, d) => s + d.purchasePrice, 0);
  const potentialSellingValue = available.reduce((s, d) => s + d.sellingPrice, 0);
  const totalSalesRevenue = bills.reduce((s, b) => s + b.grandTotal, 0);

  const soldCostMap = new Map(devices.map((d) => [d.id, d.purchasePrice]));
  const totalSoldCost = bills.reduce(
    (sum, b) =>
      sum + b.items.reduce((itemSum, it) => itemSum + (soldCostMap.get(it.deviceId) || 0), 0),
    0
  );
  const estimatedMargin = totalSalesRevenue - totalSoldCost;

  const brandRows = useMemo(() => {
    const map = new Map<
      string,
      {
        brand: string;
        total: number;
        available: number;
        sold: number;
        purchaseValue: number;
        sellingValue: number;
      }
    >();
    for (const d of activeDevices) {
      const key = d.brand || 'Other';
      const row = map.get(key) || {
        brand: key,
        total: 0,
        available: 0,
        sold: 0,
        purchaseValue: 0,
        sellingValue: 0,
      };
      row.total += 1;
      if (d.status === 'available') {
        row.available += 1;
        row.purchaseValue += d.purchasePrice;
        row.sellingValue += d.sellingPrice;
      } else if (d.status === 'sold') {
        row.sold += 1;
      }
      map.set(key, row);
    }
    return Array.from(map.values()).sort((a, b) => b.purchaseValue - a.purchaseValue);
  }, [activeDevices]);

  const paymentTotals = useMemo(() => {
    const totals: Record<PaymentMethod, { count: number; amount: number }> = {
      cash: { count: 0, amount: 0 },
      upi: { count: 0, amount: 0 },
      card: { count: 0, amount: 0 },
      emi: { count: 0, amount: 0 },
    };
    for (const b of bills) {
      totals[b.paymentMethod].count += 1;
      totals[b.paymentMethod].amount += b.grandTotal;
    }
    return totals;
  }, [bills]);

  const handleExportCsv = () => {
    const csv = devicesToCsv(devices);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(csv, `DukaanOS-stock-${stamp}.csv`, 'text/csv;charset=utf-8;');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-[#586B5F]">
          {t.totalStock}: <strong className="text-[#111B15]">{activeDevices.length}</strong> ·{' '}
          {t.available}: <strong className="text-[#00BA51]">{available.length}</strong> ·{' '}
          {t.sold}: <strong className="text-sky-700">{sold.length}</strong>
        </p>
        <button
          type="button"
          onClick={handleExportCsv}
          className="shadow-brutal-sm inline-flex min-h-[38px] items-center gap-2 border-[1.5px] border-[#111B15] bg-white px-4 py-1.5 font-mono text-xs font-bold text-[#111B15] hover:bg-[#05E562] whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          {t.exportStockCsv}
        </button>
      </div>

      {/* Summary KPI Grid */}
      <section className="shadow-brutal-lg grid grid-cols-2 divide-y-2 divide-[#111B15] border-2 border-[#111B15] bg-white lg:grid-cols-4 lg:divide-x-2 lg:divide-y-0">
        <div className="p-5">
          <p className="font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
            {t.totalSalesRevenue}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#111B15]">
            {formatINR(totalSalesRevenue)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#586B5F]">{bills.length} invoice(s)</p>
        </div>
        <div className="border-l-2 border-[#111B15] p-5 lg:border-l-0">
          <p className="font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
            {t.estimatedProfit}
          </p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              estimatedMargin >= 0 ? 'text-[#00BA51]' : 'text-rose-700'
            }`}
          >
            {formatINR(estimatedMargin)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#586B5F]">Gross rev − purchase cost</p>
        </div>
        <div className="p-5">
          <p className="font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
            {t.inventoryPurchaseValue}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#111B15]">
            {formatINR(inventoryPurchaseValue)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#586B5F]">
            {available.length} available
          </p>
        </div>
        <div className="border-l-2 border-[#111B15] bg-[#F4FBF6] p-5 lg:border-l-0">
          <p className="font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
            {t.potentialSellingValue}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#00BA51]">
            {formatINR(potentialSellingValue)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#586B5F]">
            Est. upside: {formatINR(potentialSellingValue - inventoryPurchaseValue)}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Brand Breakdown */}
        <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white xl:col-span-8">
          <div className="border-b-2 border-[#111B15] bg-[#EBF1EC] px-5 py-3">
            <h3 className="font-display text-sm font-bold tracking-[0.04em] text-[#111B15] uppercase">
              01 · {t.brandBreakdown}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] font-mono text-[10px] font-bold tracking-[0.06em] text-[#586B5F] uppercase">
                  <th className="px-5 py-2.5">{t.brand}</th>
                  <th className="px-4 py-2.5 text-right">{t.available}</th>
                  <th className="px-4 py-2.5 text-right">{t.unitsSold}</th>
                  <th className="px-4 py-2.5 text-right">{t.inventoryPurchaseValue}</th>
                  <th className="px-5 py-2.5 text-right">{t.potentialSellingValue}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D1DFD5]">
                {brandRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#586B5F]">
                      {t.noData}
                    </td>
                  </tr>
                ) : (
                  brandRows.map((r) => (
                    <tr key={r.brand} className="hover:bg-[#F0FAF3]">
                      <td className="px-5 py-3 font-bold text-[#111B15]">{r.brand}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#00BA51]">
                        {r.available}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#586B5F]">
                        {r.sold}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#111B15]">
                        {formatINR(r.purchaseValue)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold tabular-nums text-[#111B15]">
                        {formatINR(r.sellingValue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Payment Method Breakdown */}
        <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white xl:col-span-4">
          <div className="border-b-2 border-[#111B15] bg-[#EBF1EC] px-5 py-3">
            <h3 className="font-display text-sm font-bold tracking-[0.04em] text-[#111B15] uppercase">
              02 · {t.paymentBreakdown}
            </h3>
          </div>
          <ul className="divide-y divide-[#D1DFD5]">
            {(
              [
                ['upi', t.payUpi],
                ['cash', t.payCash],
                ['card', t.payCard],
                ['emi', t.payEmi],
              ] as Array<[PaymentMethod, string]>
            ).map(([key, label]) => {
              const row = paymentTotals[key];
              const pct =
                totalSalesRevenue > 0 ? Math.round((row.amount / totalSalesRevenue) * 100) : 0;
              return (
                <li key={key} className="px-5 py-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-[#111B15]">{label}</span>
                    <span className="font-mono font-bold tabular-nums text-[#00BA51]">
                      {formatINR(row.amount)}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden border border-[#111B15] bg-[#EBF1EC]">
                    <div
                      className="h-full bg-[#05E562]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#586B5F]">
                    {row.count} bill(s) · {pct}% of sales
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
