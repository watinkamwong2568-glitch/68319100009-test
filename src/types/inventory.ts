export type MovementType = 'IN' | 'OUT' | 'ADJUST';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  quantity: number;
  minStock: number;
  unitCost: number;
  imageUrl?: string | null;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  type: MovementType;
  quantity: number;
  beforeQty: number;
  afterQty: number;
  staffName: string;
  reference: string;
  note: string;
  createdAt: string;
}

export interface ActiveStaff {
  clientId: string;
  staffName: string;
  connectedAt: string;
}

export type WsServerMessage =
  | {
      type: 'init';
      payload: {
        products: Product[];
        movements: StockMovement[];
        activeStaff: ActiveStaff[];
        storageMode: 'supabase' | 'server_local';
      };
    }
  | {
      type: 'presence:update';
      payload: {
        activeStaff: ActiveStaff[];
      };
    }
  | {
      type: 'product:created';
      payload: {
        product: Product;
        movement?: StockMovement;
      };
    }
  | {
      type: 'product:updated';
      payload: {
        product: Product;
      };
    }
  | {
      type: 'product:deleted';
      payload: {
        id: string;
      };
    }
  | {
      type: 'stock:moved';
      payload: {
        product: Product;
        movement: StockMovement;
      };
    };

export interface CreateProductInput {
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  quantity: number;
  minStock: number;
  unitCost: number;
  staffName?: string;
}

export interface UpdateProductInput {
  sku?: string;
  barcode?: string;
  name?: string;
  category?: string;
  unit?: string;
  location?: string;
  minStock?: number;
  unitCost?: number;
}

export interface CreateMovementInput {
  productId: string;
  type: MovementType;
  quantity: number;
  staffName: string;
  reference?: string;
  note?: string;
}
