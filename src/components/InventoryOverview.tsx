import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
} from 'lucide-react';
import type { MovementType, Product, StockStatus } from '../types/inventory';
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  getStockStatus,
  getStockStatusMeta,
} from '../utils/format';
import { ProductThumbnail } from './ProductThumbnail';

interface InventoryOverviewProps {
  products: Product[];
  isLoading: boolean;
  recentlyUpdatedIds: Record<string, number>;
  onQuickMove: (product: Product, type: MovementType) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => Promise<void>;
  onViewLabel: (product: Product) => void;
  onOpenAddProduct: () => void;
  onGoToScanner: () => void;
}

type StatusFilter = 'all' | StockStatus;

export function InventoryOverview({
  products,
  isLoading,
  recentlyUpdatedIds,
  onQuickMove,
  onEditProduct,
  onDeleteProduct,
  onViewLabel,
  onOpenAddProduct,
  onGoToScanner,
}: InventoryOverviewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category))).sort();
    return unique;
  }, [products]);

  const kpis = useMemo(() => {
    const totalSkus = products.length;
    const totalUnits = products.reduce((sum, p) => sum + p.quantity, 0);
    const alertCount = products.filter((p) => getStockStatus(p) !== 'in_stock').length;
    const outOfStockCount = products.filter((p) => p.quantity <= 0).length;
    const totalValue = products.reduce((sum, p) => sum + p.quantity * p.unitCost, 0);
    return { totalSkus, totalUnits, alertCount, outOfStockCount, totalValue };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      const status = getStockStatus(p);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory, statusFilter]);

  const handleDelete = async (product: Product) => {
    setDeletingId(product.id);
    try {
      await onDeleteProduct(product);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="สรุปภาพรวมสต็อก">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">รายการสินค้าทั้งหมด</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatNumber(kpis.totalSkus)} <span className="text-sm font-sans font-normal text-slate-500">SKU</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ครอบคลุม {formatNumber(categories.length)} หมวดหมู่สินค้า
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">จำนวนสินค้าคงเหลือรวม</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatNumber(kpis.totalUnits)} <span className="text-sm font-sans font-normal text-slate-500">หน่วย</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">อัปเดตล่าสุดแบบ Real-time</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">แจ้งเตือนสต็อกต่ำ / หมด</p>
          <p className={`mt-2 text-2xl font-bold font-mono tabular-nums ${kpis.alertCount > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
            {formatNumber(kpis.alertCount)} <span className="text-sm font-sans font-normal text-slate-500">รายการ</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            สินค้าหมดสต็อก {formatNumber(kpis.outOfStockCount)} รายการ
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">มูลค่าสินค้าคงคลังรวม</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatCurrency(kpis.totalValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">คำนวณจากต้นทุนต่อหน่วยปัจจุบัน</p>
        </div>
      </section>

      {/* Main Inventory Table Surface */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อสินค้า, SKU, บาร์โค้ด หรือโซนจัดเก็บ..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="กรองตามหมวดหมู่"
              className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">ทุกหมวดหมู่</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="ตัวกรองสถานะสต็อก">
              {(
                [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'in_stock', label: 'พร้อมจ่าย' },
                  { id: 'low_stock', label: 'สต็อกต่ำ' },
                  { id: 'out_of_stock', label: 'หมดสต็อก' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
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
              onClick={onGoToScanner}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 sm:hidden"
            >
              <QrCode className="w-4 h-4 text-slate-500" />
              สแกน
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-base font-semibold text-slate-900">ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข</p>
            <p className="mt-1 text-sm text-slate-500">
              ลองปรับคำค้นหาหรือตัวกรองสถานะ หรือเพิ่มรายการสินค้าใหม่เข้าสู่คลัง
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {(searchQuery || selectedCategory !== 'all' || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setStatusFilter('all');
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  ล้างตัวกรอง
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAddProduct}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
                เพิ่มสินค้าใหม่
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">สินค้า / รหัสอ้างอิง</th>
                  <th className="py-3 px-3 whitespace-nowrap">บาร์โค้ด</th>
                  <th className="py-3 px-3 whitespace-nowrap">หมวดหมู่ · จุดจัดเก็บ</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">คงเหลือ</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">ขั้นต่ำ</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">ราคา/หน่วย</th>
                  <th className="py-3 px-3 whitespace-nowrap">สถานะ</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">จัดการสต็อก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredProducts.map((product) => {
                  const status = getStockStatus(product);
                  const statusMeta = getStockStatusMeta(status);
                  const isHighlighted = Boolean(recentlyUpdatedIds[product.id]);

                  return (
                    <tr
                      key={product.id}
                      className={`transition-colors duration-200 ${
                        isHighlighted ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <ProductThumbnail imageUrl={product.imageUrl} name={product.name} />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate max-w-[260px]">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                              {product.sku}
                              <span className="mx-1.5 font-sans text-slate-300" aria-hidden="true">·</span>
                              <span className="font-sans">{formatDateTime(product.updatedAt)}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {product.barcode}
                      </td>

                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        <span>{product.category}</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-800 font-medium">{product.location}</span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            status === 'out_of_stock'
                              ? 'text-red-700'
                              : status === 'low_stock'
                                ? 'text-amber-700'
                                : 'text-slate-900'
                          }`}
                        >
                          {formatNumber(product.quantity)}
                        </span>
                        <span className="ml-1 text-xs font-sans text-slate-500">
                          {product.unit}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatNumber(product.minStock)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatCurrency(product.unitCost)}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium ${statusMeta.surfaceClass} ${statusMeta.textClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onQuickMove(product, 'IN')}
                            title="รับเข้าสินค้า"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap"
                          >
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            รับเข้า
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickMove(product, 'OUT')}
                            disabled={product.quantity <= 0}
                            title="เบิกจ่ายสินค้า"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            เบิกจ่าย
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewLabel(product)}
                            title="ดู Barcode / QR Code"
                            aria-label={`ดูฉลาก ${product.name}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditProduct(product)}
                            title="แก้ไขข้อมูลสินค้า"
                            aria-label={`แก้ไข ${product.name}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={deletingId === product.id}
                            title="ลบรายการสินค้า"
                            aria-label={`ลบ ${product.name}`}
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
