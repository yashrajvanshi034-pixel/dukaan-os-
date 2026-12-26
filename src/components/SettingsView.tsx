import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Save,
  Search,
  Shield,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { Translations } from '../i18n/translations';
import { dukaanStorage } from '../services/storage';
import {
  BackupPayload,
  DukaanStoreSnapshot,
  Language,
  ShopSettings,
  StockHistoryEntry,
} from '../types/dukaan';
import { devicesToCsv, downloadFile, formatDateTime } from '../utils/imei';

interface Props {
  snapshot: DukaanStoreSnapshot;
  t: Translations;
  onSaveSettings: (next: ShopSettings, msg: string) => void;
  onRequestRestoreBackup: (payload: BackupPayload) => void;
  onRequestResetDemo: () => void;
  authUser?: User | null;
  authReady?: boolean;
  authBusy?: boolean;
  cloudReady?: boolean;
  hasLocalData?: boolean;
  offerLocalImport?: boolean;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onUploadLocalToCloud?: () => void;
}

export function SettingsView({
  snapshot,
  t,
  onSaveSettings,
  onRequestRestoreBackup,
  onRequestResetDemo,
  authUser = null,
  authReady = true,
  authBusy = false,
  cloudReady = false,
  hasLocalData = false,
  offerLocalImport = false,
  onSignIn,
  onSignOut,
  onUploadLocalToCloud,
}: Props) {
  const [tab, setTab] = useState<'history' | 'backup' | 'profile' | 'roadmap'>('history');
  const [auditSearch, setAuditSearch] = useState('');
  const [backupError, setBackupError] = useState('');
  const [shopName, setShopName] = useState(snapshot.settings.shopName);
  const [ownerName, setOwnerName] = useState(snapshot.settings.ownerName);
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(snapshot.settings.lowStockThreshold)
  );
  const [defaultGstRate, setDefaultGstRate] = useState(
    String(snapshot.settings.defaultGstRate)
  );
  const [language, setLanguage] = useState<Language>(snapshot.settings.language);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setShopName(snapshot.settings.shopName);
    setOwnerName(snapshot.settings.ownerName);
    setLowStockThreshold(String(snapshot.settings.lowStockThreshold));
    setDefaultGstRate(String(snapshot.settings.defaultGstRate));
    setLanguage(snapshot.settings.language);
  }, [
    snapshot.settings.shopName,
    snapshot.settings.ownerName,
    snapshot.settings.lowStockThreshold,
    snapshot.settings.defaultGstRate,
    snapshot.settings.language,
  ]);

  const filteredHistory = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return snapshot.history.filter((entry) => {
      if (!q) return true;
      return [entry.action, entry.summary, entry.imei, entry.invoiceNumber, entry.details]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [snapshot.history, auditSearch]);

  const handleDownloadBackup = () => {
    const payload = dukaanStorage.createBackupPayload(snapshot);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    downloadFile(
      JSON.stringify(payload, null, 2),
      `DukaanOS-backup-${stamp}.json`,
      'application/json'
    );
  };

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(
      devicesToCsv(snapshot.devices),
      `DukaanOS-stock-${stamp}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = dukaanStorage.validateBackupJson(text);
      if (!result.ok) {
        setBackupError(result.error);
        return;
      }
      onRequestRestoreBackup(result.data);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const threshold = Math.max(1, Number(lowStockThreshold) || 2);
    const gst = [0, 12, 18].includes(Number(defaultGstRate))
      ? Number(defaultGstRate)
      : snapshot.settings.defaultGstRate;
    onSaveSettings(
      {
        ...snapshot.settings,
        shopName: shopName.trim() || snapshot.settings.shopName,
        ownerName: ownerName.trim() || 'Shop Owner',
        lowStockThreshold: threshold,
        defaultGstRate: gst,
        language,
      },
      'Shop preferences saved.'
    );
  };

  const actionLabel = (action: StockHistoryEntry['action']) => {
    const map: Record<StockHistoryEntry['action'], string> = {
      added: 'Added',
      bulk_added: 'Bulk Added',
      sold: 'Sold',
      price_updated: 'Price Updated',
      archived: 'Archived',
      restored: 'Restored',
      bill_created: 'Invoice Created',
      settings_updated: 'Settings Updated',
      backup_restored: 'Backup Restored',
      data_reset: 'Data Reset',
    };
    return map[action] || action;
  };

  return (
    <div className="space-y-5">
      {/* Account & Cloud Sync Panel */}
      <div
        className={`shadow-brutal flex flex-col gap-4 border-2 border-[#111B15] px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
          authUser ? 'bg-[#F0FAF3]' : 'bg-white'
        }`}
      >
        <div className="flex min-w-0 items-start gap-3">
          {authUser ? (
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border-[1.5px] border-[#111B15] bg-[#05E562] text-[#111B15]">
              <Cloud className="h-5 w-5" />
            </div>
          ) : (
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border-[1.5px] border-[#111B15] bg-[#EBF1EC] text-[#111B15]">
              <CloudOff className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-base font-bold tracking-[0.03em] text-[#111B15] uppercase">
                {authUser ? 'Cloud Sync Active' : 'Account & Cloud Sync'}
              </p>
              {authUser && cloudReady && (
                <span className="inline-flex items-center gap-1 border border-[#111B15] bg-[#05E562] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111B15] uppercase">
                  <CheckCircle2 className="h-3 w-3" />
                  Synced
                </span>
              )}
            </div>
            {authUser ? (
              <p className="mt-0.5 break-words text-xs leading-relaxed text-[#586B5F]">
                Signed in as{' '}
                <strong className="font-mono text-[#111B15]">
                  {authUser.email || authUser.displayName}
                </strong>
                . Every bill, phone, scan, and invoice setting syncs live across your laptop and mobile.
              </p>
            ) : (
              <p className="mt-0.5 text-xs leading-relaxed text-[#586B5F]">
                Sign in with your Google account to sync the exact same bills, stock, and invoice design across your laptop and mobile automatically. Currently saving locally on this device only.
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {authUser && offerLocalImport && hasLocalData && onUploadLocalToCloud && (
            <button
              type="button"
              onClick={onUploadLocalToCloud}
              disabled={authBusy}
              className="shadow-brutal-sm inline-flex min-h-[38px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-[#05E562] px-3.5 font-mono text-xs font-bold text-[#111B15] hover:bg-[#00BA51] hover:text-white disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Local Data
            </button>
          )}
          {authUser ? (
            onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="shadow-brutal-sm inline-flex min-h-[38px] items-center gap-1.5 border-[1.5px] border-[#111B15] bg-white px-3.5 font-mono text-xs font-bold text-[#111B15] hover:bg-rose-50 hover:text-rose-800 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )
          ) : (
            onSignIn && (
              <button
                type="button"
                onClick={onSignIn}
                disabled={!authReady || authBusy}
                className="shadow-brutal inline-flex min-h-[40px] items-center gap-2 border-2 border-[#111B15] bg-[#05E562] px-4 font-mono text-xs font-bold tracking-[0.03em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {authBusy ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="shadow-brutal flex w-fit flex-wrap gap-1 border-2 border-[#111B15] bg-white p-1">
        {(
          [
            ['history', t.tabAuditHistory],
            ['backup', t.tabBackup],
            ['profile', t.tabShopProfile],
            ['roadmap', t.tabRoadmap],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[34px] px-4 font-mono text-[11px] font-bold whitespace-nowrap ${
              tab === id
                ? 'bg-[#111B15] text-white'
                : 'text-[#586B5F] hover:bg-[#EBF1EC] hover:text-[#111B15]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'history' && (
        <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white">
          <div className="border-b-2 border-[#111B15] bg-[#EBF1EC] p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#586B5F]" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder={t.auditSearchPlaceholder}
                className="min-h-[38px] w-full border-[1.5px] border-[#111B15] bg-white pl-9 pr-3 font-mono text-xs text-[#111B15] placeholder:text-[#586B5F]/70 focus:border-[#00BA51] focus:outline-none"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] font-mono text-[10px] font-bold tracking-[0.06em] text-[#586B5F] uppercase">
                  <th className="px-5 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Summary</th>
                  <th className="px-5 py-2.5">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D1DFD5]">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-sm text-[#586B5F]">
                      {t.auditEmpty}
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((h) => (
                    <tr key={h.id} className="hover:bg-[#F0FAF3]">
                      <td className="px-5 py-3 font-mono text-xs whitespace-nowrap text-[#586B5F]">
                        {formatDateTime(h.timestamp)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold whitespace-nowrap text-[#111B15]">
                        {actionLabel(h.action)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-[#111B15]">{h.summary}</p>
                        {h.details && <p className="text-xs text-[#586B5F]">{h.details}</p>}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#00BA51]">
                        {h.invoiceNumber || h.imei || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'backup' && (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="shadow-brutal-lg space-y-4 border-2 border-[#111B15] bg-white p-6">
            <h3 className="font-display text-base font-bold tracking-[0.03em] text-[#111B15] uppercase">
              Export Data
            </h3>
            <p className="text-sm text-[#586B5F]">
              {authUser ? 'Synced to your cloud account: ' : 'Currently stored in browser: '}
              <strong className="font-mono text-[#111B15]">{snapshot.devices.length}</strong> device
              record(s), <strong className="font-mono text-[#111B15]">{snapshot.bills.length}</strong>{' '}
              bill(s), <strong className="font-mono text-[#111B15]">{snapshot.history.length}</strong>{' '}
              history log(s).
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="shadow-brutal-md inline-flex min-h-[42px] items-center gap-2 border-2 border-[#111B15] bg-[#05E562] px-5 font-mono text-xs font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white"
              >
                <Download className="h-4 w-4" />
                {t.downloadBackup}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="shadow-brutal-sm inline-flex min-h-[42px] items-center gap-2 border-[1.5px] border-[#111B15] bg-white px-4 font-mono text-xs font-bold text-[#111B15] hover:bg-[#EBF1EC]"
              >
                <Download className="h-4 w-4" />
                {t.exportStockCsv}
              </button>
            </div>
          </div>

          <div className="shadow-brutal-lg space-y-4 border-2 border-[#111B15] bg-white p-6">
            <h3 className="font-display text-base font-bold tracking-[0.03em] text-[#111B15] uppercase">
              Restore / Reset
            </h3>
            <p className="text-sm text-[#586B5F]">
              Upload a valid DukaanOS JSON backup file. Every IMEI inside the backup is verified for validity and uniqueness before restore.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFile}
              className="hidden"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="shadow-brutal-sm inline-flex min-h-[42px] items-center gap-2 border-[1.5px] border-[#111B15] bg-white px-4 font-mono text-xs font-bold text-[#111B15] hover:bg-[#05E562]"
              >
                <Upload className="h-4 w-4" />
                {t.restoreBackup}
              </button>
              <button
                type="button"
                onClick={onRequestResetDemo}
                className="shadow-brutal-sm inline-flex min-h-[42px] items-center gap-2 border-[1.5px] border-rose-700 bg-rose-50 px-4 font-mono text-xs font-bold text-rose-800 hover:bg-rose-100"
              >
                <RefreshCw className="h-4 w-4" />
                {t.resetDemoData}
              </button>
            </div>
            {backupError && <p className="text-xs font-bold text-rose-700">{backupError}</p>}
          </div>
        </section>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="shadow-brutal-lg max-w-xl border-2 border-[#111B15] bg-white"
        >
          <div className="border-b-2 border-[#111B15] bg-[#EBF1EC] px-6 py-3">
            <h3 className="font-display text-sm font-bold tracking-[0.04em] text-[#111B15] uppercase">
              {t.tabShopProfile}
            </h3>
          </div>
          <div className="space-y-4 p-6">
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.shopName}
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.ownerName}
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.lowStockThreshold}
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                  {t.defaultGstRate}
                </label>
                <select
                  value={defaultGstRate}
                  onChange={(e) => setDefaultGstRate(e.target.value)}
                  className="min-h-[40px] w-full border-[1.5px] border-[#111B15] bg-[#FAFDFB] px-3 font-mono text-sm text-[#111B15] focus:border-[#00BA51] focus:outline-none"
                >
                  <option value="0">0%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] font-bold tracking-[0.05em] text-[#586B5F] uppercase">
                {t.languageLabel}
              </label>
              <div className="flex gap-2">
                {(
                  [
                    ['hinglish', 'Hinglish'],
                    ['hi', 'हिन्दी'],
                    ['en', 'English'],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`min-h-[38px] border-[1.5px] border-[#111B15] px-4 font-mono text-xs font-bold ${
                      language === code
                        ? 'shadow-brutal-sm bg-[#05E562] text-[#111B15]'
                        : 'bg-[#FAFDFB] text-[#586B5F] hover:bg-[#EBF1EC] hover:text-[#111B15]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-2">
              <button
                type="submit"
                className="shadow-brutal-md inline-flex min-h-[42px] items-center gap-2 border-2 border-[#111B15] bg-[#05E562] px-6 font-mono text-xs font-bold tracking-[0.04em] text-[#111B15] uppercase hover:bg-[#00BA51] hover:text-white"
              >
                <Save className="h-4 w-4" />
                {t.save}
              </button>
            </div>
          </div>
        </form>
      )}

      {tab === 'roadmap' && (
        <section className="shadow-brutal-lg border-2 border-[#111B15] bg-white p-6">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#00BA51]" />
            <div>
              <h3 className="font-display text-base font-bold tracking-[0.03em] text-[#111B15] uppercase">
                {t.roadmapTitle}
              </h3>
              <p className="mt-1 text-sm text-[#586B5F]">{t.roadmapDesc}</p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto border-[1.5px] border-[#111B15]">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-[1.5px] border-[#111B15] bg-[#F4FBF6] font-mono text-[10px] font-bold tracking-[0.06em] text-[#586B5F] uppercase">
                  <th className="px-4 py-2.5">Role ({t.plannedLabel})</th>
                  <th className="px-4 py-2.5">Stock Add &amp; Scan</th>
                  <th className="px-4 py-2.5">Billing &amp; Invoice</th>
                  <th className="px-4 py-2.5">Purchase Price / Profit</th>
                  <th className="px-4 py-2.5">Archive &amp; Backup</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D1DFD5] text-xs">
                <tr className="hover:bg-[#F0FAF3]">
                  <td className="px-4 py-3.5 font-bold text-[#111B15]">{t.roleOwner}</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#00BA51]">Full Access</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#00BA51]">Full Access</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#00BA51]">Visible</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#00BA51]">Full Access</td>
                </tr>
                <tr className="hover:bg-[#F0FAF3]">
                  <td className="px-4 py-3.5 font-bold text-[#111B15]">{t.roleManager}</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#00BA51]">Full Access</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#00BA51]">Full Access</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-amber-700">Configurable</td>
                  <td className="px-4 py-3.5 text-[#586B5F]">Archive with approval</td>
                </tr>
                <tr className="hover:bg-[#F0FAF3]">
                  <td className="px-4 py-3.5 font-bold text-[#111B15]">{t.roleStaff}</td>
                  <td className="px-4 py-3.5 text-[#586B5F]">Scan to pending only</td>
                  <td className="px-4 py-3.5 font-mono font-bold text-[#00BA51]">Create bills</td>
                  <td className="px-4 py-3.5 text-[#586B5F]">Hidden</td>
                  <td className="px-4 py-3.5 text-[#586B5F]">No access</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
