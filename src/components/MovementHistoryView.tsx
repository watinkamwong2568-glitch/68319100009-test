import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import type { MovementType, StockMovement } from '../types/inventory';
import { exportMovementsCsv, formatDateTime, formatNumber } from '../utils/format';

interface MovementHistoryViewProps {
  movements: StockMovement[];
}

export function MovementHistoryView({ movements }: MovementHistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | MovementType>('ALL');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return movements.filter((m) => {
      if (typeFilter !== 'ALL' && m.type !== typeFilter) return false;
      if (!q) return true;
      return (
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.barcode.toLowerCase().includes(q) ||
        m.staffName.toLowerCase().includes(q) ||
        m.reference.toLowerCase().includes(q) ||
        m.note.toLowerCase().includes(q)
      );
    });
  }, [movements, searchQuery, typeFilter]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาสินค้า, SKU, เลขที่เอกสาร หรือชื่อพนักงาน..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'ทั้งหมด' },
                { id: 'IN', label: 'รับเข้า' },
                { id: 'OUT', label: 'เบิกจ่าย' },
                { id: 'ADJUST', label: 'ปรับยอด' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => exportMovementsCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-500" />
            ดาวน์โหลด CSV
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 px-6 text-center text-sm text-slate-500">
          ไม่พบประวัติการเคลื่อนไหวที่ตรงกับเงื่อนไข
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">วัน-เวลา</th>
                <th className="py-3 px-3 whitespace-nowrap">ประเภท</th>
                <th className="py-3 px-3 whitespace-nowrap">สินค้า / SKU</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">จำนวน</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">ก่อน → หลัง</th>
                <th className="py-3 px-3 whitespace-nowrap">เอกสารอ้างอิง</th>
                <th className="py-3 pl-3 pr-5 whitespace-nowrap">ผู้ดำเนินการ / หมายเหตุ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.map((m) => {
                const badge =
                  m.type === 'IN'
                    ? { label: 'รับเข้า', cls: 'bg-emerald-50 text-emerald-700', sign: '+' }
                    : m.type === 'OUT'
                      ? { label: 'เบิกจ่าย', cls: 'bg-red-50 text-red-700', sign: '-' }
                      : { label: 'ปรับยอด', cls: 'bg-blue-50 text-blue-700', sign: '' };

                return (
                  <tr key={m.id} className="hover:bg-slate-50/80">
                    <td className="py-3 pl-5 pr-3 text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(m.createdAt)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-medium rounded-md ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-slate-900">{m.productName}</p>
                      <p className="text-xs font-mono text-slate-500 tabular-nums">{m.sku}</p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-slate-900">
                      {badge.sign}
                      {formatNumber(m.quantity)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatNumber(m.beforeQty)} → <strong className="text-slate-900">{formatNumber(m.afterQty)}</strong>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {m.reference || '—'}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{m.staffName}</p>
                      {m.note && <p className="text-slate-500 truncate max-w-xs">{m.note}</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
