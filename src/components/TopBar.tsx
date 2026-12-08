import { Menu, Plus, QrCode } from 'lucide-react';
import type { NavTab } from './Sidebar';

interface TopBarProps {
  activeTab: NavTab;
  onOpenMobileMenu: () => void;
  onOpenAddProduct: () => void;
  onQuickScan: () => void;
  lastLiveEvent: string | null;
}

const TAB_TITLES: Record<NavTab, string> = {
  inventory: 'รายการสินค้าคงเหลือ',
  movements: 'บันทึกรับเข้าและเบิกจ่าย',
  scanner: 'สแกน Barcode / QR Code',
  history: 'ประวัติการเคลื่อนไหวสต็อก',
};

export function TopBar({
  activeTab,
  onOpenMobileMenu,
  onOpenAddProduct,
  onQuickScan,
  lastLiveEvent,
}: TopBarProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-30 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 shrink-0"
          aria-label="เปิดเมนู"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">คลังสินค้า</span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="text-base font-semibold text-slate-900 truncate">
            {TAB_TITLES[activeTab]}
          </h1>
        </div>
      </div>

      <div className="hidden md:flex items-center min-w-0 text-xs text-slate-500">
        {lastLiveEvent ? (
          <span className="truncate max-w-md">อัปเดตล่าสุด: {lastLiveEvent}</span>
        ) : (
          <span className="whitespace-nowrap">ข้อมูลสินค้าซิงค์อัตโนมัติระหว่างพนักงานทุกคน</span>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {activeTab !== 'scanner' && (
          <button
            type="button"
            onClick={onQuickScan}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4 text-slate-500" />
            สแกนโค้ด
          </button>
        )}
        <button
          type="button"
          onClick={onOpenAddProduct}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          เพิ่มสินค้าใหม่
        </button>
      </div>
    </header>
  );
}
