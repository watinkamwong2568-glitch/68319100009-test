import { useState } from 'react';
import {
  ArrowLeftRight,
  Boxes,
  History,
  QrCode,
  UserCheck,
  X,
} from 'lucide-react';
import type { ActiveStaff } from '../types/inventory';

export type NavTab = 'inventory' | 'movements' | 'scanner' | 'history';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  staffName: string;
  onChangeStaffName: (name: string) => void;
  activeStaff: ActiveStaff[];
  wsConnected: boolean;
  lowStockCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof Boxes;
}> = [
  { id: 'inventory', label: 'คลังสินค้าคงเหลือ', icon: Boxes },
  { id: 'movements', label: 'รับเข้า / เบิกจ่าย', icon: ArrowLeftRight },
  { id: 'scanner', label: 'สแกน Barcode / QR', icon: QrCode },
  { id: 'history', label: 'ประวัติการเคลื่อนไหว', icon: History },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  staffName,
  onChangeStaffName,
  activeStaff,
  wsConnected,
  lowStockCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(staffName);

  const handleSaveName = () => {
    onChangeStaffName(draftName);
    setEditingName(false);
  };

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          KlangSync
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="ปิดเมนู"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="เมนูหลัก">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'inventory' && lowStockCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-amber-700 font-semibold shrink-0">
                  {lowStockCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/70">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" />
              ผู้ปฏิบัติงานปัจจุบัน
            </span>
            {!editingName && (
              <button
                type="button"
                onClick={() => {
                  setDraftName(staffName);
                  setEditingName(true);
                }}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                เปลี่ยนชื่อ
              </button>
            )}
          </div>

          {editingName ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') setEditingName(false);
                }}
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="ชื่อพนักงาน"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="px-2.5 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 shrink-0"
              >
                บันทึก
              </button>
            </div>
          ) : (
            <p className="text-sm font-medium text-slate-900 truncate">{staffName}</p>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">การซิงค์ข้อมูล</span>
            <span className={`font-medium ${wsConnected ? 'text-emerald-700' : 'text-amber-700'}`}>
              {wsConnected ? 'เชื่อมต่อ Real-time' : 'กำลังเชื่อมต่อใหม่...'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>พนักงานออนไลน์</span>
            <span className="font-mono tabular-nums text-slate-700 font-medium">
              {activeStaff.length} คน
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0 no-print">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
