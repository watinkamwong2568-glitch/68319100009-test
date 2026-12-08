import { Printer, X } from 'lucide-react';
import type { Product } from '../types/inventory';
import { BarcodeDisplay } from './BarcodeDisplay';

interface LabelModalProps {
  product: Product | null;
  onClose: () => void;
}

export function LabelModal({ product, onClose }: LabelModalProps) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="label-modal-title"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between no-print">
          <h2 id="label-modal-title" className="text-base font-semibold text-slate-900">
            ฉลากสินค้า Barcode / QR Code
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

        <div className="p-6 space-y-5">
          <div className="p-5 border border-slate-300 rounded-xl bg-white space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div className="min-w-0">
                <p className="text-xs font-mono text-slate-500">{product.sku}</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">{product.name}</p>
              </div>
              <span className="text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
                {product.location}
              </span>
            </div>

            <BarcodeDisplay value={product.barcode} size={124} />
          </div>

          <div className="flex items-center justify-end gap-2.5 no-print">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              ปิด
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Printer className="w-4 h-4" />
              พิมพ์ฉลาก
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
