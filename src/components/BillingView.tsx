import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CreditCard,
  FileText,
  Landmark,
  Printer,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { Bill, DiscountType, PaymentMethod, PhoneDevice } from '../types/dukaan';
import {
  extractImei,
  formatDateTime,
  formatINR,
  isValidGstin,
  isValidIndianPhone,
} from '../utils/imei';

interface SelectedLine {
  device: PhoneDevice;
  unitPrice: number;
}

interface Props {
  devices: PhoneDevice[];
  bills: Bill[];
  defaultGstRate: number;
  t: Translations;
  onCreateBill: (payload: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    customerGstin: string;
    items: Array<{ deviceId: string; unitPrice: number }>;
    discountType: DiscountType;
    discountValue: number;
    gstRate: number;
    gstInclusive: boolean;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => Bill | null;
  onViewInvoice: (bill: Bill) => void;
  onOpenInvoiceSettings: () => void;
}

export function BillingView({
  devices,
  bills,
  defaultGstRate,
  t,
  onCreateBill,
  onViewInvoice,
  onOpenInvoiceSettings,
}: Props) {
  const [tab, setTab] = useState<'new' | 'history'>('new');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLines, setSelectedLines] = useState<SelectedLine[]>([]);
  const [discountType, setDiscountType] = useState<DiscountType>('amount');
  const [discountValue, setDiscountValue] = useState('0');
  const [gstRate, setGstRate] = useState<number>(defaultGstRate);
  const [gstInclusive, setGstInclusive] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const selectedIds = useMemo(
    () => new Set(selectedLines.map((l) => l.device.id)),
    [selectedLines]
  );

  const availablePhones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return devices.filter((d) => {
      if (d.status !== 'available') return false;
      if (selectedIds.has(d.id)) return false;
      if (!q) return true;
      return [d.brand, d.model, d.imei1, d.imei2, d.ram, d.storage, d.colour]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [devices, searchQuery, selectedIds]);

  const addDeviceToBill = (device: PhoneDevice) => {
    if (selectedIds.has(device.id)) return;
    setSelectedLines((prev) => [...prev, { device, unitPrice: device.sellingPrice }]);
    setError('');
  };

  const handleScanEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const { imei } = extractImei(searchQuery);
    if (imei.length === 15) {
      const match = devices.find(
        (d) => d.status === 'available' && (d.imei1 === imei || d.imei2 === imei)
      );
      if (match) {
        addDeviceToBill(match);
        setSearchQuery('');
        return;
      }
      setError(`No available phone found for IMEI ${imei}.`);
    } else if (availablePhones.length === 1) {
      const onlyPhone = availablePhones[0];
      if (onlyPhone) {
        addDeviceToBill(onlyPhone);
        setSearchQuery('');
      }
    }
  };

  const removeLine = (deviceId: string) => {
    setSelectedLines((prev) => prev.filter((l) => l.device.id !== deviceId));
  };

  const updateLinePrice = (deviceId: string, price: number) => {
    setSelectedLines((prev) =>
      prev.map((l) =>
        l.device.id === deviceId
          ? { ...l, unitPrice: Number.isFinite(price) && price >= 0 ? price : 0 }
          : l
      )
    );
  };

  // Live Tax & Totals Math
  const subtotal = selectedLines.reduce((sum, l) => sum + l.unitPrice, 0);
  const rawDisc = Math.max(0, Number(discountValue) || 0);
  const discountAmount = Math.min(
    subtotal,
    discountType === 'percent' ? +(subtotal * (rawDisc / 100)).toFixed(2) : rawDisc
  );
  const afterDiscount = Math.max(0, subtotal - discountAmount);

  let taxableAmount = afterDiscount;
  let totalGst = 0;
  let grandTotal = afterDiscount;

  if (gstRate > 0) {
    if (gstInclusive) {
      taxableAmount = +(afterDiscount / (1 + gstRate / 100)).toFixed(2);
      totalGst = +(afterDiscount - taxableAmount).toFixed(2);
      grandTotal = +afterDiscount.toFixed(2);
    } else {
      taxableAmount = +afterDiscount.toFixed(2);
      totalGst = +(taxableAmount * (gstRate / 100)).toFixed(2);
      grandTotal = +(taxableAmount + totalGst).toFixed(2);
    }
  }
  const cgstAmount = +(totalGst / 2).toFixed(2);
  const sgstAmount = +(totalGst - cgstAmount).toFixed(2);

  const handleGenerate = () => {
    setError('');
    if (!customerName.trim()) {
      setError(t.validationCustomerName);
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone && !isValidIndianPhone(cleanPhone)) {
      setError(t.validationCustomerPhone);
      return;
    }
    if (customerGstin.trim() && !isValidGstin(customerGstin)) {
      setError(t.validationCustomerGstin);
      return;
    }
    if (selectedLines.length === 0) {
      setError(t.validationSelectItem);
      return;
    }

    const created = onCreateBill({
      customerName: customerName.trim(),
      customerPhone: cleanPhone,
      customerAddress: customerAddress.trim(),
      customerGstin: customerGstin.trim().toUpperCase(),
      items: selectedLines.map((l) => ({ deviceId: l.device.id, unitPrice: l.unitPrice })),
      discountType,
      discountValue: rawDisc,
      gstRate,
      gstInclusive,
      paymentMethod,
      notes: notes.trim(),
    });

    if (created) {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setCustomerGstin('');
      setSelectedLines([]);
      setDiscountValue('0');
      setNotes('');
      onViewInvoice(created);
    }
  };

  const paymentOptions: Array<{ id: PaymentMethod; label: string; icon: typeof Banknote }> = [
    { id: 'cash', label: t.payCash, icon: Banknote },
    { id: 'upi', label: t.payUpi, icon: Smartphone },
    { id: 'card', label: t.payCard, icon: CreditCard },
    { id: 'emi', label: t.payEmi, icon: Landmark },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="shadow-brutal inline-flex border-2 border-[#111B15] bg-white p-[3px]">
          <button
            type="button"
            onClick={() => setTab('new')}
            className={`px-5 py-2 text-[0.8rem] font-bold whitespace-nowrap ${
              tab === 'new' ? 'bg-[#111B15] text-white' : 'text-[#586B5F] hover:text-[#111B15]'
            }`}
          >
            {t.billingTabNew}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-5 py-2 text-[0.8rem] font-bold whitespace-nowrap ${
              tab === 'history' ? 'bg-[#111B15] text-white' : 'text-[#586B5F] hover:text-[#111B15]'
            }`}
          >
            {t.billingTabHistory} ({bills.length})
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenInvoiceSettings}
            className="shadow-brutal-sm inline-flex min-h-[36px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold text-[#111B15] uppercase hover:bg-[#05E562] whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5" />
            {t.navInvoice} · GST
          </button>
          <span className="font-mono text-[0.68rem] font-bold tracking-[0.1em] text-[#586B5F] uppercase">
            {availablePhones.length} {t.available.toUpperCase()}
          </span>
        </div>
      </div>

      {tab === 'new' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_380px]">
          {/* Left Column */}
          <div className="flex min-w-0 flex-col gap-5">
            {/* Customer Details */}
            <section className="shadow-brutal-lg flex flex-col border-2 border-[#111B15] bg-white">
              <div className="flex items-center justify-between border-b-2 border-[#111B15] bg-white px-5 py-3.5">
                <h3 className="font-display text-[1.15rem] font-bold tracking-[0.03em] text-[#111B15] uppercase">
                  {t.customerDetails}
                </h3>
                <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#586B5F] uppercase">
                  STEP 01
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                    {t.customerName} *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Amit Sharma"
                    className="border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2.5 text-[0.85rem] text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                    {t.customerPhone} ({t.optional})
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="10-digit mobile"
                    className="border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2.5 font-mono text-[0.85rem] text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                    {t.customerAddress} ({t.optional})
                  </label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Area / City"
                    className="border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2.5 text-[0.85rem] text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                    {t.customerGstin} ({t.optional})
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                    placeholder="B2B GSTIN"
                    className="border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2.5 font-mono text-[0.85rem] text-[#111B15] uppercase focus:border-[#00BA51] focus:bg-white"
                  />
                </div>
              </div>
            </section>

            {/* Product Selection List */}
            <section className="shadow-brutal-lg flex min-h-0 flex-1 flex-col border-2 border-[#111B15] bg-white">
              <div className="flex items-center justify-between border-b-2 border-[#111B15] bg-white px-5 py-3.5">
                <h3 className="font-display text-[1.15rem] font-bold tracking-[0.03em] text-[#111B15] uppercase">
                  {t.selectProducts}
                </h3>
                <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#586B5F] uppercase">
                  STEP 02
                </span>
              </div>
              <div className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] px-5 py-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleScanEnter}
                  placeholder={t.scanOrSearchImei}
                  className="w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2.5 font-mono text-[0.8rem] text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                />
              </div>

              <div className="max-h-[440px] flex-1 divide-y divide-[#D1DFD5] overflow-y-auto bg-white">
                {availablePhones.length === 0 ? (
                  <p className="px-5 py-12 text-center text-sm text-[#586B5F]">
                    {t.noAvailablePhones}
                  </p>
                ) : (
                  availablePhones.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#F0FAF3]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[0.9rem] font-bold text-[#111B15]">
                          {d.brand} {d.model}
                        </p>
                        <p className="mt-0.5 text-[0.75rem] text-[#586B5F]">
                          {[d.ram, d.storage, d.colour].filter(Boolean).join(' · ') || 'Standard'}
                        </p>
                        <p className="mt-0.5 font-mono text-[0.68rem] font-bold text-[#00BA51]">
                          IMEI: {d.imei1}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-4">
                        <span className="font-mono text-[0.95rem] font-bold tabular-nums text-[#111B15]">
                          {formatINR(d.sellingPrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => addDeviceToBill(d)}
                          className="shadow-brutal-sm border-[1.5px] border-[#111B15] bg-white px-3.5 py-1.5 font-mono text-[0.75rem] font-bold text-[#111B15] hover:bg-[#05E562] whitespace-nowrap"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Bill Summary Checkout */}
          <section className="shadow-brutal-lg flex h-fit flex-col border-2 border-[#111B15] bg-white p-5 xl:sticky xl:top-[92px]">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-display text-[1.35rem] font-bold text-[#111B15] uppercase">
                {t.billSummary}
              </h3>
              <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#586B5F] uppercase">
                STEP 03
              </span>
            </div>

            {selectedLines.length === 0 ? (
              <div className="my-3 border-[1.5px] border-dashed border-[#00BA51] bg-[#F4FBF6] p-5 text-center">
                <p className="text-[0.8rem] font-medium text-[#586B5F]">{t.noItemsSelected}</p>
              </div>
            ) : (
              <div className="my-3 divide-y divide-[#D1DFD5] border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3">
                {selectedLines.map(({ device, unitPrice }) => (
                  <div
                    key={device.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#111B15]">
                        {device.brand} {device.model}
                      </p>
                      <p className="font-mono text-[10px] font-bold text-[#00BA51]">
                        {device.imei1}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        value={unitPrice}
                        onChange={(e) => updateLinePrice(device.id, Number(e.target.value))}
                        className="h-8 w-24 border-[1.5px] border-[#111B15] bg-white px-2 text-right font-mono text-xs font-bold tabular-nums text-[#111B15]"
                        aria-label="Unit price"
                      />
                      <button
                        type="button"
                        onClick={() => removeLine(device.id)}
                        className="border border-transparent p-1 text-[#586B5F] hover:border-rose-700 hover:bg-rose-50 hover:text-rose-700"
                        aria-label={t.delete}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-1 flex-col gap-3.5">
              {/* Discount & GST */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                    {t.discount}
                  </label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min="0"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      className="h-[38px] w-full flex-1 border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-2.5 font-mono text-xs font-bold tabular-nums text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                    />
                    <div className="flex h-[38px] w-[62px] shrink-0 overflow-hidden rounded-[2px] border-[1.5px] border-[#111B15] bg-[#FAFDFB]">
                      <button
                        type="button"
                        onClick={() => setDiscountType('amount')}
                        className={`flex-1 font-mono text-[11px] font-bold ${
                          discountType === 'amount'
                            ? 'bg-[#05E562] text-[#111B15]'
                            : 'text-[#586B5F]'
                        }`}
                      >
                        ₹
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiscountType('percent')}
                        className={`flex-1 font-mono text-[11px] font-bold ${
                          discountType === 'percent'
                            ? 'bg-[#05E562] text-[#111B15]'
                            : 'text-[#586B5F]'
                        }`}
                      >
                        %
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                    {t.gstRate}
                  </label>
                  <div className="flex h-[38px] overflow-hidden rounded-[2px] border-[1.5px] border-[#111B15] bg-[#FAFDFB]">
                    {[0, 12, 18].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setGstRate(rate)}
                        className={`flex-1 font-mono text-[11px] font-bold ${
                          gstRate === rate
                            ? 'bg-[#05E562] text-[#111B15]'
                            : 'text-[#586B5F] hover:text-[#111B15]'
                        }`}
                      >
                        {rate}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {gstRate > 0 && (
                <div className="flex items-center justify-between border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-2.5 py-2">
                  <span className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#586B5F] uppercase">
                    Tax Mode
                  </span>
                  <div className="flex overflow-hidden rounded-[2px] border-[1.5px] border-[#111B15] bg-white">
                    <button
                      type="button"
                      onClick={() => setGstInclusive(true)}
                      className={`px-2.5 py-1 font-mono text-[10.5px] font-bold ${
                        gstInclusive ? 'bg-[#05E562] text-[#111B15]' : 'text-[#586B5F]'
                      }`}
                    >
                      Inclusive
                    </button>
                    <button
                      type="button"
                      onClick={() => setGstInclusive(false)}
                      className={`px-2.5 py-1 font-mono text-[10.5px] font-bold ${
                        !gstInclusive ? 'bg-[#05E562] text-[#111B15]' : 'text-[#586B5F]'
                      }`}
                    >
                      Exclusive
                    </button>
                  </div>
                </div>
              )}

              {/* Payment Method */}
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.paymentMethod}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {paymentOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`flex min-h-[40px] items-center justify-center gap-1.5 border-[1.5px] border-[#111B15] text-[0.78rem] font-bold transition-colors ${
                          active
                            ? 'shadow-brutal -translate-x-px -translate-y-px bg-[#05E562] text-[#111B15]'
                            : 'shadow-brutal-sm bg-white text-[#111B15] hover:bg-[#F0FAF3]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.billNotes} ({t.optional})
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Free tempered glass, charger note..."
                  className="border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 py-2 text-[0.82rem] text-[#111B15] focus:border-[#00BA51] focus:bg-white"
                />
              </div>

              {/* Live Calculation */}
              <div className="mt-1 flex flex-col gap-1.5 border-t-2 border-[#111B15] pt-3">
                <div className="flex justify-between text-[0.82rem] font-medium text-[#586B5F]">
                  <span>{t.subtotal}</span>
                  <span className="font-mono font-bold tabular-nums text-[#111B15]">
                    {formatINR(subtotal, true)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[0.82rem] font-medium text-[#586B5F]">
                    <span>{t.discount}</span>
                    <span className="font-mono font-bold tabular-nums text-[#00BA51]">
                      −{formatINR(discountAmount, true)}
                    </span>
                  </div>
                )}
                {gstRate > 0 && (
                  <>
                    <div className="flex justify-between text-[0.75rem] text-[#586B5F]">
                      <span>{t.taxableAmount}</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(taxableAmount, true)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[0.75rem] text-[#586B5F]">
                      <span>
                        {t.cgst} ({gstRate / 2}%) + {t.sgst} ({gstRate / 2}%)
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatINR(cgstAmount, true)} + {formatINR(sgstAmount, true)}
                      </span>
                    </div>
                  </>
                )}
                <div className="mt-1 flex items-center justify-between border-t-2 border-[#111B15] pt-3">
                  <span className="font-display text-[1.15rem] font-bold text-[#111B15] uppercase">
                    {t.grandTotal}
                  </span>
                  <span className="font-display text-[1.85rem] leading-none font-bold tabular-nums text-[#111B15]">
                    {formatINR(grandTotal, true)}
                  </span>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 border-[1.5px] border-rose-700 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleGenerate}
                className="font-display shadow-brutal-md inline-flex w-full items-center justify-center gap-2 border-2 border-[#111B15] bg-[#05E562] py-3.5 text-[1.25rem] font-bold tracking-[0.05em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white"
              >
                <Printer className="h-5 w-5" />
                {t.generateInvoice}
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* Bills History Tab */
        <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] font-mono text-[10px] font-bold tracking-[0.08em] text-[#586B5F] uppercase">
                  <th className="px-5 py-3">Invoice #</th>
                  <th className="px-4 py-3">{t.date}</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items / IMEI</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">{t.grandTotal}</th>
                  <th className="px-5 py-3 text-right">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D1DFD5]">
                {bills.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-[#586B5F]">
                      {t.billsHistoryEmpty}
                    </td>
                  </tr>
                ) : (
                  bills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-[#F0FAF3]">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#111B15]">
                        {bill.invoiceNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#586B5F]">
                        {formatDateTime(bill.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#111B15]">{bill.customerName}</p>
                        {bill.customerPhone && (
                          <p className="font-mono text-xs text-[#586B5F]">{bill.customerPhone}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {bill.items.map((it) => (
                          <div key={it.deviceId}>
                            <span className="font-bold text-[#111B15]">
                              {it.brand} {it.model}
                            </span>
                            <span className="ml-1.5 font-mono font-bold text-[#00BA51]">
                              {it.imei1}
                            </span>
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#586B5F] uppercase">
                        {bill.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#111B15]">
                        {formatINR(bill.grandTotal, true)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onViewInvoice(bill)}
                          className="shadow-brutal-sm inline-flex items-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-3 py-1.5 font-mono text-[11px] font-bold text-[#111B15] hover:bg-[#05E562]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          {t.print}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
