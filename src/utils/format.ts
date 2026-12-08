import type { Product, StockMovement, StockStatus } from '../types/inventory';

export function getStockStatus(product: Pick<Product, 'quantity' | 'minStock'>): StockStatus {
  if (product.quantity <= 0) return 'out_of_stock';
  if (product.quantity <= product.minStock) return 'low_stock';
  return 'in_stock';
}

export function getStockStatusMeta(status: StockStatus): {
  label: string;
  textClass: string;
  surfaceClass: string;
} {
  switch (status) {
    case 'out_of_stock':
      return {
        label: 'หมดสต็อก',
        textClass: 'text-red-700',
        surfaceClass: 'bg-red-50',
      };
    case 'low_stock':
      return {
        label: 'สต็อกต่ำ',
        textClass: 'text-amber-700',
        surfaceClass: 'bg-amber-50',
      };
    default:
      return {
        label: 'พร้อมจ่าย',
        textClass: 'text-emerald-700',
        surfaceClass: 'bg-emerald-50',
      };
  }
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('th-TH').format(value);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('th-TH', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function exportMovementsCsv(movements: StockMovement[]): void {
  const headers = [
    'วัน-เวลา',
    'ประเภท',
    'SKU',
    'บาร์โค้ด',
    'ชื่อสินค้า',
    'จำนวนที่เปลี่ยน',
    'ยอดก่อนหน้า',
    'ยอดคงเหลือใหม่',
    'เลขที่อ้างอิง',
    'ผู้ดำเนินการ',
    'หมายเหตุ',
  ];

  const typeLabel = (t: StockMovement['type']) =>
    t === 'IN' ? 'รับเข้า' : t === 'OUT' ? 'เบิกจ่าย' : 'ปรับยอด';

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = movements.map((m) =>
    [
      formatDateTime(m.createdAt),
      typeLabel(m.type),
      m.sku,
      m.barcode,
      m.productName,
      m.quantity,
      m.beforeQty,
      m.afterQty,
      m.reference,
      m.staffName,
      m.note,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
