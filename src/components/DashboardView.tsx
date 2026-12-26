import { AlertTriangle, ArrowRight, FileText, Layers, Plus, ReceiptText, ScanBarcode } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { Bill, PageId, PhoneDevice } from '../types/dukaan';
import { formatDateTime, formatINR, isToday } from '../utils/imei';

interface LowStockGroup {
  key: string;
  brand: string;
  model: string;
  ram: string;
  storage: string;
  colour: string;
  supplier: string;
  purchasePrice: number;
  sellingPrice: number;
  count: number;
}

interface Props {
  devices: PhoneDevice[];
  bills: Bill[];
  lowStockThreshold: number;
  shopName: string;
  t: Translations;
  onNavigate: (page: PageId) => void;
  onOpenAddSingle: (prefill?: Partial<PhoneDevice>) => void;
  onOpenAddBulk: () => void;
  onViewInvoice: (bill: Bill) => void;
}

export function DashboardView({
  devices,
  bills,
  lowStockThreshold,
  shopName,
  t,
  onNavigate,
  onOpenAddSingle,
  onOpenAddBulk,
  onViewInvoice,
}: Props) {
  const nonArchived = devices.filter((d) => d.status !== 'archived');
  const available = devices.filter((d) => d.status === 'available');
  const sold = devices.filter((d) => d.status === 'sold');
  const availableValue = available.reduce((sum, d) => sum + d.purchasePrice, 0);

  const todaysBills = bills.filter((b) => isToday(b.createdAt));
  const todaySalesTotal = todaysBills.reduce((sum, b) => sum + b.grandTotal, 0);

  const groupMap = new Map<string, LowStockGroup>();
  for (const d of available) {
    const key = [d.brand, d.model, d.ram, d.storage].join('|').toLowerCase();
    const existing = groupMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      groupMap.set(key, {
        key,
        brand: d.brand,
        model: d.model,
        ram: d.ram,
        storage: d.storage,
        colour: d.colour,
        supplier: d.supplier,
        purchasePrice: d.purchasePrice,
        sellingPrice: d.sellingPrice,
        count: 1,
      });
    }
  }

  const lowStockGroups = Array.from(groupMap.values())
    .filter((g) => g.count <= lowStockThreshold)
    .sort((a, b) => a.count - b.count);

  const recentBills = bills.slice(0, 5);
  const recentStock = [...nonArchived]
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, 5);

  return (
    <div className="space-y-4">
      {/* Welcome Card */}
      <section className="shadow-brutal-md border-2 border-[#111B15] bg-white px-5 py-4">
        <div className="flex flex-col justify-between gap-3.5 lg:flex-row lg:items-center">
          <div>
            <p className="font-mono text-[10.5px] font-bold tracking-[0.1em] text-[#00BA51] uppercase">
              {shopName ? (
                <>
                  {shopName}
                  <span className="mx-2 text-[#D1DFD5]">·</span>
                </>
              ) : null}
              <span className="text-[#111B15]">Made by Yash Rajvanshi</span>
            </p>
            <h2 className="font-display mt-0.5 text-[1.7rem] leading-tight font-bold tracking-[0.02em] text-[#111B15] uppercase">
              {t.welcomeGreeting}
            </h2>
            <p className="mt-0.5 text-sm text-[#586B5F]">{t.welcomeSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="font-display shadow-brutal inline-flex min-h-[40px] items-center gap-2 border-2 border-[#111B15] bg-[#05E562] px-4 py-1.5 text-[0.95rem] font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white whitespace-nowrap"
            >
              <ReceiptText className="h-4 w-4" />
              {t.newBillCta}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quickscan')}
              className="font-display shadow-brutal inline-flex min-h-[40px] items-center gap-2 border-2 border-[#111B15] bg-white px-4 py-1.5 text-[0.95rem] font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#F0FAF3] whitespace-nowrap"
            >
              <ScanBarcode className="h-4 w-4" />
              {t.startQuickScan}
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="shadow-brutal-md grid grid-cols-2 divide-y-2 divide-[#111B15] border-2 border-[#111B15] bg-white lg:grid-cols-4 lg:divide-x-2 lg:divide-y-0">
        <div className="p-4">
          <p className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#586B5F] uppercase">
            {t.todaySales}
          </p>
          <p className="font-display mt-1.5 text-[1.75rem] leading-none font-bold tabular-nums text-[#111B15]">
            {formatINR(todaySalesTotal)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] font-bold text-[#586B5F]">
            {todaysBills.length} {t.billsToday}
          </p>
        </div>
        <div className="border-l-2 border-[#111B15] p-4 lg:border-l-0">
          <p className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#586B5F] uppercase">
            {t.totalStock}
          </p>
          <p className="font-display mt-1.5 text-[1.75rem] leading-none font-bold tabular-nums text-[#111B15]">
            {nonArchived.length}
          </p>
          <p className="mt-1.5 font-mono text-[11px] font-bold text-[#586B5F]">
            {sold.length} {t.sold.toLowerCase()}
          </p>
        </div>
        <div className="bg-[#F4FBF6] p-4">
          <p className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#586B5F] uppercase">
            {t.availablePhones}
          </p>
          <p className="font-display mt-1.5 text-[1.75rem] leading-none font-bold tabular-nums text-[#00BA51]">
            {available.length}
          </p>
          <p className="mt-1.5 font-mono text-[11px] font-bold text-[#111B15]">
            {t.stockValue}: <span className="tabular-nums">{formatINR(availableValue)}</span>
          </p>
        </div>
        <div className="border-l-2 border-[#111B15] p-4 lg:border-l-0">
          <p className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#586B5F] uppercase">
            {t.lowStockAlerts}
          </p>
          <p
            className={`font-display mt-1.5 text-[1.75rem] leading-none font-bold tabular-nums ${
              lowStockGroups.length > 0 ? 'text-amber-700' : 'text-[#111B15]'
            }`}
          >
            {lowStockGroups.length}
          </p>
          <p className="mt-1.5 font-mono text-[11px] font-bold text-[#586B5F]">
            ≤ {lowStockThreshold} {t.units} · {t.modelsLow}
          </p>
        </div>
      </section>

      {/* Quick Action Bar */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onOpenAddSingle()}
          className="shadow-brutal flex min-h-[46px] items-center justify-between border-2 border-[#111B15] bg-white px-4 py-2.5 text-left transition-colors hover:bg-[#05E562]"
        >
          <span className="flex items-center gap-2.5 text-sm font-bold text-[#111B15]">
            <Plus className="h-4 w-4 shrink-0" />
            <span className="truncate">{t.addSingleStock}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#111B15]" />
        </button>
        <button
          type="button"
          onClick={onOpenAddBulk}
          className="shadow-brutal flex min-h-[46px] items-center justify-between border-2 border-[#111B15] bg-white px-4 py-2.5 text-left transition-colors hover:bg-[#05E562]"
        >
          <span className="flex items-center gap-2.5 text-sm font-bold text-[#111B15]">
            <Layers className="h-4 w-4 shrink-0" />
            <span className="truncate">{t.addBulkStock}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#111B15]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('invoice')}
          className="shadow-brutal flex min-h-[46px] items-center justify-between border-2 border-[#111B15] bg-white px-4 py-2.5 text-left transition-colors hover:bg-[#05E562]"
        >
          <span className="flex items-center gap-2.5 text-sm font-bold text-[#111B15]">
            <FileText className="h-4 w-4 shrink-0" />
            <span className="truncate">{t.navInvoice}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#111B15]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('stock')}
          className="shadow-brutal flex min-h-[46px] items-center justify-between border-2 border-[#111B15] bg-white px-4 py-2.5 text-left transition-colors hover:bg-[#05E562]"
        >
          <span className="truncate text-sm font-bold text-[#111B15]">
            {t.viewAllStock}{' '}
            <span className="font-mono text-[#00BA51]">({available.length})</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#111B15]" />
        </button>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Recent Transactions */}
        <section className="shadow-brutal-lg flex flex-col border-2 border-[#111B15] bg-white xl:col-span-7">
          <div className="flex items-center justify-between border-b-2 border-[#111B15] bg-white px-5 py-3.5">
            <h3 className="font-display text-lg font-bold tracking-[0.03em] text-[#111B15] uppercase">
              {t.recentTransactions}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="font-mono text-[11px] font-bold text-[#00BA51] hover:text-[#111B15] uppercase whitespace-nowrap"
            >
              {t.newBillCta} →
            </button>
          </div>
          {recentBills.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#586B5F]">
              {t.recentTransactionsEmpty}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
                    <th className="px-5 py-2.5">Invoice</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5">Device</th>
                    <th className="px-4 py-2.5 text-right">{t.amount}</th>
                    <th className="px-5 py-2.5 text-right">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D1DFD5]">
                  {recentBills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-[#F0FAF3]">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#111B15]">
                        {bill.invoiceNumber}
                        <span className="mt-0.5 block font-sans text-[11px] font-normal text-[#586B5F]">
                          {formatDateTime(bill.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-[#111B15]">{bill.customerName}</span>
                        <span className="block font-mono text-[10px] font-bold text-[#586B5F] uppercase">
                          {bill.paymentMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[#111B15]">
                        {bill.items[0] ? `${bill.items[0].brand} ${bill.items[0].model}` : '—'}
                        {bill.items.length > 1 && ` +${bill.items.length - 1}`}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#111B15]">
                        {formatINR(bill.grandTotal)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onViewInvoice(bill)}
                          className="font-mono text-[11px] font-bold text-[#00BA51] underline hover:text-[#111B15] whitespace-nowrap"
                        >
                          {t.viewInvoice}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Alerts */}
        <section className="shadow-brutal-lg flex flex-col border-2 border-[#111B15] bg-white xl:col-span-5">
          <div className="flex items-center justify-between border-b-2 border-[#111B15] bg-white px-5 py-3.5">
            <h3 className="font-display flex items-center gap-2 text-lg font-bold tracking-[0.03em] text-[#111B15] uppercase">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              {t.lowStockTitle}
            </h3>
            <span className="font-mono text-[10px] font-bold text-[#586B5F] uppercase">
              ≤ {lowStockThreshold} {t.units}
            </span>
          </div>
          {lowStockGroups.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#586B5F]">
              {t.lowStockEmpty}
            </p>
          ) : (
            <ul className="divide-y divide-[#D1DFD5]">
              {lowStockGroups.slice(0, 6).map((group) => (
                <li
                  key={group.key}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F0FAF3]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-bold text-[#111B15]">
                      {group.brand} {group.model}
                    </p>
                    <p className="text-xs text-[#586B5F]">
                      {[group.ram, group.storage].filter(Boolean).join(' / ') || 'Standard'}
                      {' · '}
                      <span className="font-mono font-bold text-amber-700">
                        {group.count} left
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAddSingle({
                        brand: group.brand,
                        model: group.model,
                        ram: group.ram,
                        storage: group.storage,
                        colour: group.colour,
                        supplier: group.supplier,
                        purchasePrice: group.purchasePrice,
                        sellingPrice: group.sellingPrice,
                      })
                    }
                    className="shadow-brutal-sm min-h-[34px] shrink-0 border-[1.5px] border-[#111B15] bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#111B15] uppercase hover:bg-[#05E562]"
                  >
                    {t.restockBtn}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recently Added Stock */}
      <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white">
        <div className="flex items-center justify-between border-b-2 border-[#111B15] bg-white px-5 py-3.5">
          <h3 className="font-display text-lg font-bold tracking-[0.03em] text-[#111B15] uppercase">
            {t.recentlyAddedStock}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="font-mono text-[11px] font-bold text-[#00BA51] hover:text-[#111B15] uppercase whitespace-nowrap"
          >
            {t.viewAllStock} →
          </button>
        </div>
        {recentStock.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-[#586B5F]">
            {t.recentlyAddedEmpty}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
                  <th className="px-5 py-2.5">
                    {t.brand} / {t.model}
                  </th>
                  <th className="px-4 py-2.5">{t.imei1}</th>
                  <th className="px-4 py-2.5 text-right">{t.purchasePrice}</th>
                  <th className="px-4 py-2.5 text-right">{t.sellingPrice}</th>
                  <th className="px-5 py-2.5 text-right">{t.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D1DFD5]">
                {recentStock.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F0FAF3]">
                    <td className="px-5 py-3">
                      <span className="font-bold text-[#111B15]">
                        {d.brand} {d.model}
                      </span>
                      <span className="block text-xs text-[#586B5F]">
                        {[d.ram, d.storage, d.colour].filter(Boolean).join(' · ') || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#00BA51]">
                      {d.imei1}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#586B5F]">
                      {formatINR(d.purchasePrice)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#111B15]">
                      {formatINR(d.sellingPrice)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-[11px] font-bold uppercase">
                      <span
                        className={
                          d.status === 'available' ? 'text-[#00BA51]' : 'text-[#586B5F]'
                        }
                      >
                        {d.status === 'available' ? t.available : t.sold}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
