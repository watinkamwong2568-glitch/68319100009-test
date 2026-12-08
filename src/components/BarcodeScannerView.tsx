import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Printer,
  Search,
} from 'lucide-react';
import type { MovementType, Product } from '../types/inventory';
import { formatNumber, getStockStatus, getStockStatusMeta } from '../utils/format';
import { ProductThumbnail } from './ProductThumbnail';
import { BarcodeDisplay } from './BarcodeDisplay';

interface BarcodeScannerViewProps {
  products: Product[];
  staffName: string;
  onLookupByCode: (code: string) => Promise<Product | null>;
  onRecordMovement: (input: {
    productId: string;
    type: MovementType;
    quantity: number;
    reference?: string;
    note?: string;
    staffName?: string;
  }) => Promise<unknown>;
  onViewLabel: (product: Product) => void;
}

const SCANNER_REGION_ID = 'klangsync-qr-reader';

export function BarcodeScannerView({
  products,
  staffName,
  onLookupByCode,
  onRecordMovement,
  onViewLabel,
}: BarcodeScannerViewProps) {
  const [manualCode, setManualCode] = useState('');
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [scanStatusMsg, setScanStatusMsg] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);

  const [quickQty, setQuickQty] = useState(1);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });

  // Keep scannedProduct synced with real-time products updates from WebSocket!
  const liveProduct = scannedProduct
    ? products.find((p) => p.id === scannedProduct.id) || scannedProduct
    : null;

  const handleCodeLookup = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      setScanError(null);
      setActionMsg(null);
      setManualCode(code);

      // Local fast match first, then server lookup
      const localMatch = products.find(
        (p) =>
          p.barcode.toLowerCase() === code.toLowerCase() ||
          p.sku.toLowerCase() === code.toLowerCase()
      );
      const found = localMatch || (await onLookupByCode(code));
      if (found) {
        setScannedProduct(found);
        setScanStatusMsg(`พบสินค้าจากรหัส "${code}"`);
      } else {
        setScannedProduct(null);
        setScanError(`ไม่พบสินค้าที่มีรหัสบาร์โค้ดหรือ SKU "${code}" ในระบบ`);
      }
    },
    [onLookupByCode, products]
  );

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) {
      setCameraActive(false);
      return;
    }
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  const startCamera = async () => {
    setScanError(null);
    setCameraBusy(true);
    try {
      await stopCamera();
      const html5Qr = new Html5Qrcode(SCANNER_REGION_ID, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.UPC_A,
        ],
        verbose: false,
      });
      scannerRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 160 } },
        (decodedText) => {
          const now = Date.now();
          if (
            lastScannedRef.current.code === decodedText &&
            now - lastScannedRef.current.at < 1500
          ) {
            return;
          }
          lastScannedRef.current = { code: decodedText, at: now };
          void handleCodeLookup(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
      setCameraActive(true);
    } catch (err) {
      setCameraActive(false);
      setScanError(
        err instanceof Error && err.message
          ? `ไม่สามารถเปิดกล้องได้: ${err.message} (สามารถใช้ช่องกรอกรหัสหรือเครื่องสแกน USB แทนได้)`
          : 'ไม่สามารถเข้าถึงกล้องได้ กรุณาตรวจสอบสิทธิ์การใช้งานกล้อง หรือใช้ช่องกรอกรหัสสินค้าด้านล่าง'
      );
    } finally {
      setCameraBusy(false);
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleQuickAction = async (type: MovementType) => {
    if (!liveProduct) return;
    setActionBusy(true);
    setActionMsg(null);
    try {
      await onRecordMovement({
        productId: liveProduct.id,
        type,
        quantity: quickQty,
        staffName,
        note: `สแกนโค้ด ${liveProduct.barcode}`,
      });
      setActionMsg({
        kind: 'success',
        text:
          type === 'IN'
            ? `รับเข้า +${quickQty} ${liveProduct.unit} สำเร็จ (อัปเดต Real-time แล้ว)`
            : `เบิกจ่าย -${quickQty} ${liveProduct.unit} สำเร็จ (อัปเดต Real-time แล้ว)`,
      });
    } catch (err) {
      setActionMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถอัปเดตสต็อกได้',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const statusMeta = liveProduct ? getStockStatusMeta(getStockStatus(liveProduct)) : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Camera & USB/Manual Barcode Scanner */}
      <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">สแกน Barcode / QR Code</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              รองรับกล้องเว็บแคม/มือถือ และเครื่องยิงบาร์โค้ด USB
            </p>
          </div>

          {cameraActive ? (
            <button
              type="button"
              onClick={() => void stopCamera()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 whitespace-nowrap"
            >
              <CameraOff className="w-4 h-4" />
              ปิดกล้อง
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startCamera()}
              disabled={cameraBusy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              {cameraBusy ? 'กำลังเปิดกล้อง...' : 'เปิดกล้องสแกน'}
            </button>
          )}
        </div>

        <div className="relative bg-slate-900 rounded-xl overflow-hidden min-h-[240px] flex items-center justify-center border border-slate-200">
          <div id={SCANNER_REGION_ID} className="w-full" />
          {!cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-300">
              <Camera className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm font-medium text-white">กล้องสแกนยังไม่เปิดใช้งาน</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                กดปุ่ม "เปิดกล้องสแกน" ด้านบน หรือพิมพ์/ยิงบาร์โค้ดในช่องด้านล่างได้ทันที
              </p>
            </div>
          )}
        </div>

        {/* Manual / USB Wedge Barcode Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleCodeLookup(manualCode);
          }}
          className="space-y-2"
        >
          <label htmlFor="scanner-manual-input" className="block text-xs font-medium text-slate-700">
            กรอกรหัสบาร์โค้ด / SKU (หรือยิงจากเครื่องสแกน USB)
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="scanner-manual-input"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="เช่น 8851001001012 หรือ SKU-1001"
                className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              ค้นหา
            </button>
          </div>
        </form>

        {/* Quick Sample Barcodes for immediate verification */}
        {products.length > 0 && (
          <div className="pt-3 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 mb-2">
              ทดสอบสแกนด่วนจากรหัสสินค้าในคลัง:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {products.slice(0, 5).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void handleCodeLookup(p.barcode)}
                  className="px-2.5 py-1 text-xs font-mono bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors"
                >
                  {p.barcode}
                </button>
              ))}
            </div>
          </div>
        )}

        {scanError && (
          <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
            {scanError}
          </div>
        )}
      </section>

      {/* Right: Scanned Product Detail & Direct Stock Action */}
      <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
        {!liveProduct ? (
          <div className="py-16 text-center space-y-2">
            <p className="text-base font-semibold text-slate-900">รอรับรหัสสินค้าจากการสแกน</p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              เมื่อสแกน Barcode หรือ QR Code ระบบจะแสดงข้อมูลสินค้า ยอดคงเหลือล่าสุด และปุ่มรับเข้า-เบิกจ่ายทันที
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {scanStatusMsg && (
              <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{scanStatusMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="flex items-center gap-4 min-w-0">
                <ProductThumbnail
                  imageUrl={liveProduct.imageUrl}
                  name={liveProduct.name}
                  sizeClass="w-16 h-16"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {liveProduct.sku}
                    </span>
                    {statusMeta && (
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-md ${statusMeta.surfaceClass} ${statusMeta.textClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-1 truncate">
                    {liveProduct.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {liveProduct.category} · {liveProduct.location}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <p className="text-xs text-slate-500">จำนวนคงเหลือล่าสุด</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatNumber(liveProduct.quantity)}{' '}
                  <span className="text-sm font-sans font-normal text-slate-500">
                    {liveProduct.unit}
                  </span>
                </p>
              </div>
            </div>

            {/* Direct Stock Adjustment Controls */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">ปรับจำนวนสต็อกด่วน</p>
                  <p className="text-xs text-slate-500">
                    ผู้ดำเนินการ: {staffName}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="scan-quick-qty" className="text-xs text-slate-600">
                    จำนวน:
                  </label>
                  <input
                    id="scan-quick-qty"
                    type="number"
                    min={1}
                    value={quickQty}
                    onChange={(e) => setQuickQty(Math.max(1, Number(e.target.value)))}
                    className="w-20 px-2.5 py-1.5 text-center text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleQuickAction('IN')}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  รับเข้า (+{quickQty})
                </button>
                <button
                  type="button"
                  disabled={actionBusy || liveProduct.quantity < quickQty}
                  onClick={() => void handleQuickAction('OUT')}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-40 rounded-lg transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  เบิกจ่าย (-{quickQty})
                </button>
              </div>

              {actionMsg && (
                <p
                  className={`text-xs font-medium ${
                    actionMsg.kind === 'success' ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {actionMsg.text}
                </p>
              )}
            </div>

            {/* Label & QR Preview */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-700">
                  รหัส QR Code และ Barcode ประจำสินค้า
                </p>
                <button
                  type="button"
                  onClick={() => onViewLabel(liveProduct)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <Printer className="w-3.5 h-3.5" />
                  เปิดหน้าต่างพิมพ์ฉลาก
                </button>
              </div>
              <BarcodeDisplay value={liveProduct.barcode} size={120} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
