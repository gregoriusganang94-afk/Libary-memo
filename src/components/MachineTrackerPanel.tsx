import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  Database,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { formatDateIndo } from '../lib/dateUtils';
import { MEMO_LOCATIONS } from '../lib/memoUtils';
import { fetchServerMachineStats } from '../services/firestoreService';
import type { ServerMachineSummary, SessionUser } from '../types';
import { StatusLabel } from './StatusLabel';

type MachineSortMode = 'count' | 'recent' | 'name';

interface MachineTrackerPanelProps {
  user: SessionUser;
  autoLoad?: boolean;
  inModal?: boolean;
  onOpenMemoByDocId?: (docId: string) => void;
}

export const MachineTrackerPanel: React.FC<MachineTrackerPanelProps> = ({
  user,
  autoLoad = false,
  inModal = false,
  onOpenMemoByDocId,
}) => {
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [machines, setMachines] = useState<ServerMachineSummary[]>([]);
  const [totalServerMemos, setTotalServerMemos] = useState(0);
  const [fetchedAtMs, setFetchedAtMs] = useState<number | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [sortMode, setSortMode] = useState<MachineSortMode>('count');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(30);

  const loadFromServer = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchServerMachineStats(user.userId);
      setMachines(res.machines);
      setTotalServerMemos(res.totalServerMemos);
      setFetchedAtMs(res.fetchedAtMs);
      setFromCache(res.fromCache);
      setHasLoaded(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil data mesin dari server Firestore.'
      );
    } finally {
      setLoading(false);
    }
  }, [user.userId]);

  useEffect(() => {
    if (autoLoad && !hasLoaded && !loading) {
      loadFromServer();
    }
  }, [autoLoad, hasLoaded, loading, loadFromServer]);

  const locationOptions = useMemo(() => {
    const set = new Set<string>(MEMO_LOCATIONS);
    for (const m of machines) {
      for (const loc of m.locations) {
        if (loc) set.add(loc);
      }
    }
    return Array.from(set);
  }, [machines]);

  const filteredMachines = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = machines.filter((m) => {
      if (locationFilter !== 'ALL' && !m.locations.includes(locationFilter)) {
        return false;
      }
      if (q) {
        const hay = `${m.machineName} ${m.locations.join(' ')} ${m.categories.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'count') {
      sorted.sort((a, b) => {
        if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
        return b.lastReportedAtMs - a.lastReportedAtMs;
      });
    } else if (sortMode === 'recent') {
      sorted.sort((a, b) => b.lastReportedAtMs - a.lastReportedAtMs);
    } else {
      sorted.sort((a, b) => a.machineName.localeCompare(b.machineName, 'id'));
    }
    return sorted;
  }, [machines, searchTerm, locationFilter, sortMode]);

  useEffect(() => {
    setVisibleLimit(30);
  }, [searchTerm, locationFilter, sortMode]);

  const matchingTotalMemos = useMemo(
    () => filteredMachines.reduce((sum, m) => sum + m.totalCount, 0),
    [filteredMachines]
  );

  const displayedMachines = useMemo(() => {
    if (searchTerm.trim()) return filteredMachines;
    return filteredMachines.slice(0, visibleLimit);
  }, [filteredMachines, searchTerm, visibleLimit]);

  const wrapperClass = inModal
    ? 'space-y-4'
    : 'bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4';

  return (
    <div className={wrapperClass}>
      {!inModal && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Lacak Nama Mesin di Database Server
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Cek jumlah seluruh memo yang tercatat untuk tiap mesin di database server saat ini (termasuk riwayat bulan sebelumnya).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadFromServer}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>
              {loading
                ? 'Menghitung dari Server...'
                : hasLoaded
                ? 'Muat Ulang Server'
                : 'Cek Data Mesin Server'}
            </span>
          </button>
        </div>
      )}

      {inModal && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
            {fetchedAtMs ? (
              <span className="tabular-nums">
                Data server per: <strong>{formatDateIndo(fetchedAtMs, true)}</strong>
                {fromCache ? ' (cache lokal karena offline)' : ' (langsung dari server)'}
              </span>
            ) : (
              <span>Menarik indeks seluruh nama mesin dari database server...</span>
            )}
          </div>

          <button
            type="button"
            onClick={loadFromServer}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60 min-h-[36px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Memuat...' : 'Muat Ulang Server'}</span>
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {!hasLoaded && !loading ? (
        <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-800 px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Tekan tombol <strong>Cek Data Mesin Server</strong> di atas untuk membaca jumlah memo per nama mesin secara langsung dari database server (hemat kuota saat tidak digunakan).
        </div>
      ) : loading && !hasLoaded ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-16 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3 py-2.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Jumlah Nama Mesin
              </span>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {machines.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3 py-2.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Memo di Server
              </span>
              <p className="text-lg font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
                {totalServerMemos}
              </p>
            </div>
            {!inModal && fetchedAtMs && (
              <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3 py-2.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Waktu Cek Server
                </span>
                <p className="text-xs font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200 mt-1">
                  {formatDateIndo(fetchedAtMs, true)}
                  {fromCache ? ' (Cache)' : ''}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ketik nama mesin (misal: SM-74, Foil, Potong)..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 min-h-[42px]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Hapus pencarian mesin"
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Filter lokasi mesin"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 min-h-[42px]"
              >
                <option value="ALL">Semua Lokasi</option>
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Urutkan mesin"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as MachineSortMode)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 min-h-[42px]"
              >
                <option value="count">Memo Terbanyak</option>
                <option value="recent">Terbaru Dilapor</option>
                <option value="name">Nama Mesin (A–Z)</option>
              </select>
            </div>
          </div>

          {(searchTerm.trim() || locationFilter !== 'ALL') && (
            <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 py-2 text-xs text-blue-900 dark:text-blue-200 flex flex-wrap items-center justify-between gap-2 tabular-nums">
              <span>
                Ditemukan <strong>{filteredMachines.length}</strong> nama mesin · Total{' '}
                <strong>{matchingTotalMemos} memo</strong> tercatat di server database saat ini
              </span>
              {(searchTerm.trim() || locationFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setLocationFilter('ALL');
                  }}
                  className="font-semibold underline"
                >
                  Reset Filter
                </button>
              )}
            </div>
          )}

          {displayedMachines.length === 0 ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-8 text-center">
              <Cpu className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Tidak ada nama mesin yang cocok di server
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Coba kata kunci lain atau ubah filter lokasi.
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
              {displayedMachines.map((machine) => {
                const isExpanded = expandedKey === machine.key;
                return (
                  <div key={machine.key} className="bg-white/60 dark:bg-slate-900/60">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedKey(isExpanded ? null : machine.key)
                      }
                      className="w-full text-left px-3.5 sm:px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex items-start gap-2.5">
                        <span className="mt-0.5 text-slate-400 dark:text-slate-500 shrink-0">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 break-words">
                            {machine.machineName}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              {machine.locations.length > 0
                                ? machine.locations.join(', ')
                                : 'Lokasi belum diisi'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{machine.categories.join(', ')}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Terakhir: {formatDateIndo(machine.lastReportedAtMs, true)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-mono text-base sm:text-lg font-bold text-blue-700 dark:text-blue-400 tabular-nums leading-tight">
                          {machine.totalCount} memo
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {machine.activeCount > 0
                            ? `${machine.activeCount} aktif · ${machine.finishedCount} selesai`
                            : `${machine.finishedCount} selesai`}
                          {machine.cancelledCount > 0 ? ` · ${machine.cancelledCount} batal` : ''}
                        </p>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 px-4 py-3 space-y-2">
                        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Riwayat Memo Terbaru pada Mesin Ini ({machine.recentMemos.length} dari {machine.totalCount} memo):
                        </p>
                        <div className="divide-y divide-slate-200/70 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                          {machine.recentMemos.map((item) => (
                            <button
                              key={item.docId}
                              type="button"
                              onClick={() => onOpenMemoByDocId?.(item.docId)}
                              className="w-full text-left px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                                    {item.memoNumber || item.docId.slice(0, 8)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    {item.category}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-slate-500 dark:text-slate-400">
                                    {item.location}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate tabular-nums">
                                  {formatDateIndo(item.reportedAtMs, true)} · Pelapor: {item.reporterName || '—'}
                                  {item.technicianName ? ` · Teknisi: ${item.technicianName}` : ''}
                                </p>
                              </div>
                              <div className="shrink-0">
                                <StatusLabel status={item.status} />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!searchTerm.trim() && filteredMachines.length > visibleLimit && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 40)}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 min-h-[38px]"
              >
                Tampilkan Lebih Banyak ({filteredMachines.length - visibleLimit} mesin lainnya)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
