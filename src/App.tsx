import { useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useInventorySync } from './hooks/useInventorySync';
import { Sidebar, type NavTab } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { InventoryOverview } from './components/InventoryOverview';
import { StockMovementPanel } from './components/StockMovementPanel';
import { BarcodeScannerView } from './components/BarcodeScannerView';
import { MovementHistoryView } from './components/MovementHistoryView';
import { ProductModal } from './components/ProductModal';
import { LabelModal } from './components/LabelModal';
import { getStockStatus } from './utils/format';
import type { MovementType, Product } from './types/inventory';

export default function App() {
  const {
    products,
    movements,
    activeStaff,
    isLoading,
    wsConnected,
    error,
    staffName,
    setStaffName,
    recentlyUpdatedIds,
    lastLiveEvent,
    createProduct,
    updateProduct,
    deleteProduct,
    recordMovement,
    lookupByCode,
    refresh,
  } = useInventorySync();

  const [activeTab, setActiveTab] = useState<NavTab>('inventory');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [labelProduct, setLabelProduct] = useState<Product | null>(null);

  const [movementPreset, setMovementPreset] = useState<{
    productId: string | null;
    type: MovementType;
  }>({ productId: null, type: 'IN' });

  const lowStockCount = useMemo(
    () => products.filter((p) => getStockStatus(p) !== 'in_stock').length,
    [products]
  );

  const handleQuickMove = (product: Product, type: MovementType) => {
    setMovementPreset({ productId: product.id, type });
    setActiveTab('movements');
  };

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductModalOpen(true);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        staffName={staffName}
        onChangeStaffName={setStaffName}
        activeStaff={activeStaff}
        wsConnected={wsConnected}
        lowStockCount={lowStockCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddProduct={handleOpenAddProduct}
          onQuickScan={() => setActiveTab('scanner')}
          lastLiveEvent={lastLiveEvent}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {error && (
            <div
              role="alert"
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-4 text-sm text-red-800"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => void refresh()}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-red-200 rounded-lg hover:bg-red-100 shrink-0"
              >
                ลองใหม่
              </button>
            </div>
          )}

          {activeTab === 'inventory' && (
            <InventoryOverview
              products={products}
              isLoading={isLoading}
              recentlyUpdatedIds={recentlyUpdatedIds}
              onQuickMove={handleQuickMove}
              onEditProduct={handleEditProduct}
              onDeleteProduct={async (p) => {
                await deleteProduct(p.id);
              }}
              onViewLabel={setLabelProduct}
              onOpenAddProduct={handleOpenAddProduct}
              onGoToScanner={() => setActiveTab('scanner')}
            />
          )}

          {activeTab === 'movements' && (
            <StockMovementPanel
              products={products}
              movements={movements}
              staffName={staffName}
              initialProductId={movementPreset.productId}
              initialType={movementPreset.type}
              onSubmitMovement={async (input) => {
                await recordMovement(input);
              }}
              onGoToScanner={() => setActiveTab('scanner')}
            />
          )}

          {activeTab === 'scanner' && (
            <BarcodeScannerView
              products={products}
              staffName={staffName}
              onLookupByCode={lookupByCode}
              onRecordMovement={recordMovement}
              onViewLabel={setLabelProduct}
            />
          )}

          {activeTab === 'history' && <MovementHistoryView movements={movements} />}
        </main>
      </div>

      <ProductModal
        open={productModalOpen}
        editingProduct={editingProduct}
        onClose={() => setProductModalOpen(false)}
        onCreate={async (input) => {
          await createProduct({ ...input, staffName });
        }}
        onUpdate={async (id, input) => {
          await updateProduct(id, input);
        }}
      />

      <LabelModal product={labelProduct} onClose={() => setLabelProduct(null)} />
    </div>
  );
}
