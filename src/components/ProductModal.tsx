import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import type { CreateProductInput, Product, UpdateProductInput } from '../types/inventory';

interface ProductModalProps {
  open: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onCreate: (input: CreateProductInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateProductInput) => Promise<void>;
}

function generateBarcode(): string {
  const random9 = Math.floor(100000000 + Math.random() * 900000000);
  return `885${random9}1`;
}

export function ProductModal({
  open,
  editingProduct,
  onClose,
  onCreate,
  onUpdate,
}: ProductModalProps) {
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('อุปกรณ์คลังสินค้า');
  const [unit, setUnit] = useState('ชิ้น');
  const [location, setLocation] = useState('โซน A-01');
  const [quantity, setQuantity] = useState(0);
  const [minStock, setMinStock] = useState(5);
  const [unitCost, setUnitCost] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setSku(editingProduct.sku);
      setBarcode(editingProduct.barcode);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setLocation(editingProduct.location);
      setQuantity(editingProduct.quantity);
      setMinStock(editingProduct.minStock);
      setUnitCost(editingProduct.unitCost);
    } else {
      const codeSuffix = Math.floor(1000 + Math.random() * 9000);
      setSku(`SKU-${codeSuffix}`);
      setBarcode(generateBarcode());
      setName('');
      setCategory('อุปกรณ์คลังสินค้า');
      setUnit('ชิ้น');
      setLocation('โซน A-01');
      setQuantity(10);
      setMinStock(5);
      setUnitCost(250);
    }
  }, [open, editingProduct]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (editingProduct) {
        await onUpdate(editingProduct.id, {
          sku,
          barcode,
          name,
          category,
          unit,
          location,
          minStock,
          unitCost,
        });
      } else {
        await onCreate({
          sku,
          barcode,
          name,
          category,
          unit,
          location,
          quantity,
          minStock,
          unitCost,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลสินค้าได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 no-print">
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="product-modal-title" className="text-base font-semibold text-slate-900">
            {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่เข้าคลัง'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="prod-name" className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อสินค้า *
            </label>
            <input
              id="prod-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น กล่องพัสดุฝาชน เบอร์ C"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-sku" className="block text-xs font-medium text-slate-700 mb-1">
                รหัส SKU *
              </label>
              <input
                id="prod-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>

            <div>
              <label htmlFor="prod-barcode" className="block text-xs font-medium text-slate-700 mb-1">
                รหัส Barcode / QR *
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="prod-barcode"
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setBarcode(generateBarcode())}
                  title="สุ่มรหัสบาร์โค้ดใหม่"
                  className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-category" className="block text-xs font-medium text-slate-700 mb-1">
                หมวดหมู่
              </label>
              <input
                id="prod-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prod-location" className="block text-xs font-medium text-slate-700 mb-1">
                โซนจัดเก็บ
              </label>
              <input
                id="prod-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prod-unit" className="block text-xs font-medium text-slate-700 mb-1">
                หน่วยนับ
              </label>
              <input
                id="prod-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {!editingProduct && (
              <div>
                <label htmlFor="prod-qty" className="block text-xs font-medium text-slate-700 mb-1">
                  จำนวนเริ่มต้น
                </label>
                <input
                  id="prod-qty"
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div>
              <label htmlFor="prod-min" className="block text-xs font-medium text-slate-700 mb-1">
                จุดแจ้งเตือนขั้นต่ำ
              </label>
              <input
                id="prod-min"
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prod-cost" className="block text-xs font-medium text-slate-700 mb-1">
                ราคา/หน่วย (บาท)
              </label>
              <input
                id="prod-cost"
                type="number"
                min={0}
                value={unitCost}
                onChange={(e) => setUnitCost(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'กำลังบันทึก...' : editingProduct ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
