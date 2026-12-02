import React from 'react';
import { Cpu, X } from 'lucide-react';
import type { SessionUser } from '../types';
import { MachineTrackerPanel } from './MachineTrackerPanel';

interface MachineTrackerModalProps {
  user: SessionUser;
  onClose: () => void;
  onOpenMemoByDocId: (docId: string) => void;
}

export const MachineTrackerModal: React.FC<MachineTrackerModalProps> = ({
  user,
  onClose,
  onOpenMemoByDocId,
}) => {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 p-3 sm:p-4">
      <div className="w-full sm:max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl max-h-[86dvh] sm:max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                Lacak Nama Mesin (Database Server)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Jumlah memo tercatat untuk setiap mesin di server database saat ini
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pelacakan mesin"
            className="p-2 -mr-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <MachineTrackerPanel
            user={user}
            autoLoad
            inModal
            onOpenMemoByDocId={onOpenMemoByDocId}
          />
        </div>

        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
