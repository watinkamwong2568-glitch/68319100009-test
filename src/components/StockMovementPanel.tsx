import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  QrCode,
  SlidersHorizontal,
} from 'lucide-react';
import type { MovementType, Product, StockMovement } from '../types/inventory';
import { formatDateTime, formatNumber } from '../utils/format';
import { ProductThumbnail } from './ProductThumbnail';

interface StockMovementPanelProps {
  products: Product[];
  movements: StockMovement[];
  staffName: string;
  initialProductId?: string | null;
  initialType?: MovementType;
  onSubmitMovement: (input: {
    productId: string;
    type: MovementType;
    quantity: number;
    reference?: string;
    note?: string;
    staffName?: string;
  }) => Promise<void>;
  onGoToScanner: () => void;
}

export function StockMovementPanel({
  products,
  movements,
  staffName,
  initialProductId,
  initialType = 'IN',
  onSubmitMovement,
  onGoToScanner,
}: StockMovementPanelProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId || products[0]?.id || ''
  );
  const [type, setType] = useState<MovementType>(initialType);
  const [quantity, setQuantity] = useState<number>(1);
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (initialProductId) {
      setSelectedProductId(initialProductId);
    } else if (!selectedProductId && products[0]?.id) {
      setSelectedProductId(products[0].id);
    }
  }, [initialProductId, products, selectedProductId]);

  useEffect(() => {
    setType(initialType);
  }, [initialType]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  useEffect(() => {
    if (type === 'ADJUST' && selectedProduct) {
      setQuantity(selectedProduct.quantity);
    } else if (type !== 'ADJUST' && quantity <= 0) {
      setQuantity(1);
    }
  }, [type, selectedProduct]);

  const projectedQty = useMemo(() => {
    if (!selectedProduct) return 0;
    const safeQty = Math.max(0, Math.floor(Number(quantity) || 0));
    if (type === 'IN') return selectedProduct.quantity + safeQty;
    if (type === 'OUT') return selectedProduct.quantity - safeQty;
    return safeQty;
  }, [selectedProduct, type, quantity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      await onSubmitMovement({
        productId: selectedProduct.id,
        type,
        quantity,
        reference,
        note,
        staffName,
      });
      setReference('');
      setNote('');
      if (type !== 'ADJUST') setQuantity(1);
      setFeedback({
        kind: 'success',
        text: `บันทึกรายการ ${selectedProduct.name} สำเร็จและซิงค์ข้อมูลแล้ว`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถบันทึกรายการได้',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Movement Entry Form */}
      <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">ทำรายการรับเข้า / เบิกจ่ายสินค้า</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ยอดคงเหลือจะถูกอัปเดตไปยังพนักงานทุกคนทันทีเมื่อบันทึก
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToScanner}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4 text-slate-500" />
            เลือกจากสแกนเนอร์
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Type Switcher */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">ประเภทรายการ</label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setType('IN')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  type === 'IN'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                รับเข้า (Stock In)
              </button>
              <button
                type="button"
                onClick={() => setType('OUT')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  type === 'OUT'
                    ? 'bg-white text-red-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                เบิกจ่าย (Stock Out)
              </button>
              <button
                type="button"
                onClick={() => setType('ADJUST')}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  type === 'ADJUST'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                ปรับยอดตรวจนับ
              </button>
            </div>
          </div>

          {/* Product Selector */}
          <div>
            <label htmlFor="movement-product" className="block text-xs font-medium text-slate-700 mb-1.5">
              เลือกสินค้า
            </label>
            <select
              id="movement-product"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} · {p.name} (คงเหลือ {formatNumber(p.quantity)} {p.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Selected Product Context */}
          {selectedProduct && (
            <div className="flex items-center justify-between gap-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center gap-3 min-w-0">
                <ProductThumbnail imageUrl={selectedProduct.imageUrl} name={selectedProduct.name} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {selectedProduct.name}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {selectedProduct.sku} · {selectedProduct.barcode} ·{' '}
                    <span className="font-sans">{selectedProduct.location}</span>
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-slate-500">ยอดปัจจุบัน</p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {formatNumber(selectedProduct.quantity)}{' '}
                  <span className="text-xs font-sans font-normal text-slate-500">
                    {selectedProduct.unit}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Quantity & Projected Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="movement-qty" className="block text-xs font-medium text-slate-700 mb-1.5">
                {type === 'ADJUST' ? 'ยอดคงเหลือใหม่ที่ตรวจนับได้' : 'จำนวนที่ทำรายการ'}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(type === 'ADJUST' ? 0 : 1, q - 1))}
                  className="px-3 py-2 text-sm font-mono bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"
                >
                  -1
                </button>
                <input
                  id="movement-qty"
                  type="number"
                  min={type === 'ADJUST' ? 0 : 1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(0, Number(e.target.value)))}
                  className="flex-1 min-w-0 px-3 py-2 text-center text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="px-3 py-2 text-sm font-mono bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 10)}
                  className="px-2.5 py-2 text-xs font-mono bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"
                >
                  +10
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-center">
              <span className="text-xs text-slate-500">ยอดคงเหลือหลังบันทึก</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`text-xl font-bold font-mono tabular-nums ${
                    projectedQty < 0
                      ? 'text-red-700'
                      : projectedQty === 0
                        ? 'text-amber-700'
                        : 'text-slate-900'
                  }`}
                >
                  {formatNumber(projectedQty)}
                </span>
                {selectedProduct && (
                  <span className="text-xs text-slate-500">{selectedProduct.unit}</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="movement-ref" className="block text-xs font-medium text-slate-700 mb-1.5">
                เลขที่เอกสารอ้างอิง (PO / DO)
              </label>
              <input
                id="movement-ref"
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder={type === 'IN' ? 'เช่น PO-2026-0320' : 'เช่น DO-2026-0845'}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="movement-note" className="block text-xs font-medium text-slate-700 mb-1.5">
                หมายเหตุเพิ่มเติม
              </label>
              <input
                id="movement-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น รับจากซัพพลายเออร์ / ส่งสาขา"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {feedback && (
            <div
              role="alert"
              className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
                feedback.kind === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {feedback.kind === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              ผู้บันทึก: <strong className="text-slate-700">{staffName}</strong>
            </span>
            <button
              type="submit"
              disabled={submitting || !selectedProduct || projectedQty < 0}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:pointer-events-none transition-colors whitespace-nowrap"
            >
              {submitting ? 'กำลังบันทึก...' : 'ยืนยันบันทึกรายการ'}
            </button>
          </div>
        </form>
      </section>

      {/* Right: Real-Time Recent Movements Feed */}
      <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">รายการเคลื่อนไหวล่าสุด (Real-time)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            แสดง 8 รายการล่าสุดจากพนักงานทุกคนในคลัง
          </p>
        </div>

        {movements.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            ยังไม่มีประวัติการเคลื่อนไหวสินค้า
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {movements.slice(0, 8).map((m) => {
              const badge =
                m.type === 'IN'
                  ? { label: 'รับเข้า', cls: 'bg-emerald-50 text-emerald-700', sign: '+' }
                  : m.type === 'OUT'
                    ? { label: 'เบิกจ่าย', cls: 'bg-red-50 text-red-700', sign: '-' }
                    : { label: 'ปรับยอด', cls: 'bg-blue-50 text-blue-700', sign: '' };

              return (
                <li key={m.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-md ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        {m.sku}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-900 truncate">
                      {m.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {m.staffName}
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                      {formatDateTime(m.createdAt)}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {badge.sign}
                      {formatNumber(m.quantity)}
                    </p>
                    <p className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                      {formatNumber(m.beforeQty)} → {formatNumber(m.afterQty)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
