import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateMovementInput,
  CreateProductInput,
  Product,
  StockMovement,
  UpdateProductInput,
} from '../src/types/inventory.ts';

interface PersistedState {
  products: Product[];
  movements: StockMovement[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'inventory.json');

const nowMinusMinutes = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

const SEED_PRODUCTS: Product[] = [
  {
    id: 'prod-1001',
    sku: 'SKU-1001',
    barcode: '8851001001012',
    name: 'เครื่องสแกนบาร์โค้ดไร้สาย 2D',
    category: 'อุปกรณ์คลังสินค้า',
    unit: 'เครื่อง',
    location: 'โซน A-01',
    quantity: 24,
    minStock: 8,
    unitCost: 2450,
    imageUrl: '/src/assets/images/prod_barcode_scanner_1796721253289.jpg',
    updatedAt: nowMinusMinutes(45),
  },
  {
    id: 'prod-1002',
    sku: 'SKU-1002',
    barcode: '8851001001029',
    name: 'เครื่องพิมพ์สติกเกอร์ความร้อน 4x6 นิ้ว',
    category: 'อุปกรณ์คลังสินค้า',
    unit: 'เครื่อง',
    location: 'โซน A-02',
    quantity: 6,
    minStock: 10,
    unitCost: 3890,
    imageUrl: '/src/assets/images/prod_thermal_printer_1796721253528.jpg',
    updatedAt: nowMinusMinutes(120),
  },
  {
    id: 'prod-2001',
    sku: 'SKU-2001',
    barcode: '8851002002018',
    name: 'เทปกาวใสอุตสาหกรรม 2 นิ้ว (แพ็ก 6 ม้วน)',
    category: 'วัสดุแพ็คกิ้ง',
    unit: 'แพ็ก',
    location: 'โซน B-04',
    quantity: 145,
    minStock: 30,
    unitCost: 280,
    imageUrl: '/src/assets/images/prod_packing_tape_1796721252563.jpg',
    updatedAt: nowMinusMinutes(30),
  },
  {
    id: 'prod-3001',
    sku: 'SKU-3001',
    barcode: '8851003003014',
    name: 'หมวกนิรภัยมาตรฐาน มอก. สีขาว',
    category: 'อุปกรณ์เซฟตี้',
    unit: 'ใบ',
    location: 'โซน C-01',
    quantity: 42,
    minStock: 15,
    unitCost: 390,
    imageUrl: '/src/assets/images/prod_safety_helmet_1796721254052.jpg',
    updatedAt: nowMinusMinutes(210),
  },
  {
    id: 'prod-2002',
    sku: 'SKU-2002',
    barcode: '8851002002025',
    name: 'กล่องลูกฟูก 5 ชั้น 16x12x6 นิ้ว (มัด 20 ใบ)',
    category: 'วัสดุแพ็คกิ้ง',
    unit: 'มัด',
    location: 'โซน B-01',
    quantity: 18,
    minStock: 25,
    unitCost: 460,
    imageUrl: '/src/assets/images/prod_cardboard_boxes_1796721253574.jpg',
    updatedAt: nowMinusMinutes(18),
  },
  {
    id: 'prod-2003',
    sku: 'SKU-2003',
    barcode: '8851002002032',
    name: 'ฟิล์มยืดพันพาเลท 50 ซม. x 300 ม.',
    category: 'วัสดุแพ็คกิ้ง',
    unit: 'ม้วน',
    location: 'โซน B-02',
    quantity: 0,
    minStock: 12,
    unitCost: 310,
    imageUrl: null,
    updatedAt: nowMinusMinutes(12),
  },
  {
    id: 'prod-4001',
    sku: 'SKU-4001',
    barcode: '8851004004010',
    name: 'รถลากพาเลทไฮดรอลิก 2.5 ตัน',
    category: 'เครื่องจักรและขนถ่าย',
    unit: 'คัน',
    location: 'โซน D-01',
    quantity: 5,
    minStock: 2,
    unitCost: 9500,
    imageUrl: null,
    updatedAt: nowMinusMinutes(360),
  },
  {
    id: 'prod-1003',
    sku: 'SKU-1003',
    barcode: '8851001001036',
    name: 'กระดาษสติกเกอร์ความร้อน 100x150 มม. (500 ดวง)',
    category: 'วัสดุสิ้นเปลือง',
    unit: 'ม้วน',
    location: 'โซน A-03',
    quantity: 64,
    minStock: 20,
    unitCost: 145,
    imageUrl: null,
    updatedAt: nowMinusMinutes(75),
  },
];

const SEED_MOVEMENTS: StockMovement[] = [
  {
    id: 'mov-9004',
    productId: 'prod-2003',
    productName: 'ฟิล์มยืดพันพาเลท 50 ซม. x 300 ม.',
    sku: 'SKU-2003',
    barcode: '8851002002032',
    type: 'OUT',
    quantity: 10,
    beforeQty: 10,
    afterQty: 0,
    staffName: 'วิภา (ฝ่ายจัดส่ง)',
    reference: 'DO-2026-0842',
    note: 'เบิกจ่ายสำหรับแพ็กพาเลทส่งสาขาชลบุรี',
    createdAt: nowMinusMinutes(12),
  },
  {
    id: 'mov-9003',
    productId: 'prod-2002',
    productName: 'กล่องลูกฟูก 5 ชั้น 16x12x6 นิ้ว (มัด 20 ใบ)',
    sku: 'SKU-2002',
    barcode: '8851002002025',
    type: 'OUT',
    quantity: 12,
    beforeQty: 30,
    afterQty: 18,
    staffName: 'ธนากร (ฝ่ายแพ็คกิ้ง)',
    reference: 'DO-2026-0841',
    note: 'เบิกจ่ายรอบบ่าย',
    createdAt: nowMinusMinutes(18),
  },
  {
    id: 'mov-9002',
    productId: 'prod-2001',
    productName: 'เทปกาวใสอุตสาหกรรม 2 นิ้ว (แพ็ก 6 ม้วน)',
    sku: 'SKU-2001',
    barcode: '8851002002018',
    type: 'IN',
    quantity: 50,
    beforeQty: 95,
    afterQty: 145,
    staffName: 'สมชาย (ฝ่ายคลัง)',
    reference: 'PO-2026-0319',
    note: 'รับเข้าสต็อกจากซัพพลายเออร์รอบเช้า',
    createdAt: nowMinusMinutes(30),
  },
  {
    id: 'mov-9001',
    productId: 'prod-1001',
    productName: 'เครื่องสแกนบาร์โค้ดไร้สาย 2D',
    sku: 'SKU-1001',
    barcode: '8851001001012',
    type: 'IN',
    quantity: 8,
    beforeQty: 16,
    afterQty: 24,
    staffName: 'สมชาย (ฝ่ายคลัง)',
    reference: 'PO-2026-0315',
    note: 'ตรวจรับสินค้าเข้าคลังเรียบร้อย',
    createdAt: nowMinusMinutes(45),
  },
];

class InventoryStore {
  private state: PersistedState;
  private supabase: SupabaseClient | null = null;
  public readonly storageMode: 'supabase' | 'server_local';

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (supabaseUrl && supabaseKey) {
      this.supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false },
      });
      this.storageMode = 'supabase';
    } else {
      this.storageMode = 'server_local';
    }

    this.state = this.loadLocalState();
  }

  private loadLocalState(): PersistedState {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as PersistedState;
        if (Array.isArray(parsed.products) && Array.isArray(parsed.movements)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read local inventory file, using seed data:', err);
    }

    const seeded: PersistedState = {
      products: SEED_PRODUCTS,
      movements: SEED_MOVEMENTS,
    };
    this.saveLocalState(seeded);
    return seeded;
  }

  private saveLocalState(state: PersistedState) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpPath = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
      fs.renameSync(tmpPath, DATA_FILE);
    } catch (err) {
      console.error('Failed to persist inventory file:', err);
    }
  }

  public async initializeFromSupabaseIfConfigured(): Promise<void> {
    if (!this.supabase) return;
    try {
      const [{ data: productsData, error: prodErr }, { data: movData, error: movErr }] =
        await Promise.all([
          this.supabase.from('products').select('*').order('updated_at', { ascending: false }),
          this.supabase
            .from('stock_movements')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(200),
        ]);

      if (prodErr || movErr) {
        console.warn('Supabase query fallback to local store:', prodErr?.message || movErr?.message);
        return;
      }

      if (productsData && productsData.length > 0) {
        this.state.products = productsData.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          sku: String(row.sku),
          barcode: String(row.barcode),
          name: String(row.name),
          category: String(row.category),
          unit: String(row.unit),
          location: String(row.location),
          quantity: Number(row.quantity),
          minStock: Number(row.min_stock ?? row.minStock ?? 0),
          unitCost: Number(row.unit_cost ?? row.unitCost ?? 0),
          imageUrl: (row.image_url ?? row.imageUrl ?? null) as string | null,
          updatedAt: String(row.updated_at ?? row.updatedAt ?? new Date().toISOString()),
        }));
      }

      if (movData && movData.length > 0) {
        this.state.movements = movData.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          productId: String(row.product_id ?? row.productId),
          productName: String(row.product_name ?? row.productName),
          sku: String(row.sku),
          barcode: String(row.barcode),
          type: row.type as StockMovement['type'],
          quantity: Number(row.quantity),
          beforeQty: Number(row.before_qty ?? row.beforeQty),
          afterQty: Number(row.after_qty ?? row.afterQty),
          staffName: String(row.staff_name ?? row.staffName),
          reference: String(row.reference ?? ''),
          note: String(row.note ?? ''),
          createdAt: String(row.created_at ?? row.createdAt ?? new Date().toISOString()),
        }));
      }
    } catch (err) {
      console.warn('Supabase sync initialization skipped:', err);
    }
  }

  public getAll(): PersistedState {
    return {
      products: [...this.state.products],
      movements: [...this.state.movements],
    };
  }

  public lookupByCode(code: string): Product | undefined {
    const normalized = code.trim().toLowerCase();
    if (!normalized) return undefined;
    return (
      this.state.products.find(
        (p) => p.barcode.toLowerCase() === normalized || p.sku.toLowerCase() === normalized
      ) ??
      this.state.products.find(
        (p) =>
          p.barcode.toLowerCase().includes(normalized) ||
          p.sku.toLowerCase().includes(normalized) ||
          p.name.toLowerCase().includes(normalized)
      )
    );
  }

  public async createProduct(
    input: CreateProductInput
  ): Promise<{ product: Product; movement?: StockMovement }> {
    const sku = input.sku.trim();
    const barcode = input.barcode.trim();
    const name = input.name.trim();

    if (!sku || !barcode || !name) {
      throw new Error('กรุณากรอกรหัส SKU, บาร์โค้ด และชื่อสินค้าให้ครบถ้วน');
    }

    const duplicateSku = this.state.products.find(
      (p) => p.sku.toLowerCase() === sku.toLowerCase()
    );
    if (duplicateSku) {
      throw new Error(`รหัส SKU "${sku}" มีอยู่ในระบบแล้ว`);
    }

    const duplicateBarcode = this.state.products.find(
      (p) => p.barcode.toLowerCase() === barcode.toLowerCase()
    );
    if (duplicateBarcode) {
      throw new Error(`รหัสบาร์โค้ด "${barcode}" มีอยู่ในระบบแล้ว`);
    }

    const quantity = Math.max(0, Math.floor(Number(input.quantity) || 0));
    const minStock = Math.max(0, Math.floor(Number(input.minStock) || 0));
    const unitCost = Math.max(0, Number(input.unitCost) || 0);
    const now = new Date().toISOString();

    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      sku,
      barcode,
      name,
      category: input.category.trim() || 'ทั่วไป',
      unit: input.unit.trim() || 'ชิ้น',
      location: input.location.trim() || 'โซนทั่วไป',
      quantity,
      minStock,
      unitCost,
      imageUrl: null,
      updatedAt: now,
    };

    let movement: StockMovement | undefined;
    if (quantity > 0) {
      movement = {
        id: `mov-${crypto.randomUUID().slice(0, 8)}`,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        barcode: product.barcode,
        type: 'IN',
        quantity,
        beforeQty: 0,
        afterQty: quantity,
        staffName: input.staffName?.trim() || 'เจ้าหน้าที่คลังสินค้า',
        reference: 'INIT-STOCK',
        note: 'บันทึกยอดตั้งต้นเมื่อเพิ่มสินค้าใหม่',
        createdAt: now,
      };
      this.state.movements.unshift(movement);
    }

    this.state.products.unshift(product);
    this.saveLocalState(this.state);

    if (this.supabase) {
      try {
        await this.supabase.from('products').insert({
          id: product.id,
          sku: product.sku,
          barcode: product.barcode,
          name: product.name,
          category: product.category,
          unit: product.unit,
          location: product.location,
          quantity: product.quantity,
          min_stock: product.minStock,
          unit_cost: product.unitCost,
          image_url: product.imageUrl,
          updated_at: product.updatedAt,
        });
        if (movement) {
          await this.supabase.from('stock_movements').insert({
            id: movement.id,
            product_id: movement.productId,
            product_name: movement.productName,
            sku: movement.sku,
            barcode: movement.barcode,
            type: movement.type,
            quantity: movement.quantity,
            before_qty: movement.beforeQty,
            after_qty: movement.afterQty,
            staff_name: movement.staffName,
            reference: movement.reference,
            note: movement.note,
            created_at: movement.createdAt,
          });
        }
      } catch (err) {
        console.error('Supabase insert error:', err);
      }
    }

    return { product, movement };
  }

  public async updateProduct(id: string, input: UpdateProductInput): Promise<Product> {
    const idx = this.state.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error('ไม่พบสินค้าที่ต้องการแก้ไข');
    }

    const existing = this.state.products[idx];
    const nextSku = input.sku !== undefined ? input.sku.trim() : existing.sku;
    const nextBarcode = input.barcode !== undefined ? input.barcode.trim() : existing.barcode;

    if (
      this.state.products.some(
        (p) => p.id !== id && p.sku.toLowerCase() === nextSku.toLowerCase()
      )
    ) {
      throw new Error(`รหัส SKU "${nextSku}" ซ้ำกับรายการอื่น`);
    }
    if (
      this.state.products.some(
        (p) => p.id !== id && p.barcode.toLowerCase() === nextBarcode.toLowerCase()
      )
    ) {
      throw new Error(`รหัสบาร์โค้ด "${nextBarcode}" ซ้ำกับรายการอื่น`);
    }

    const updated: Product = {
      ...existing,
      sku: nextSku || existing.sku,
      barcode: nextBarcode || existing.barcode,
      name: input.name !== undefined ? input.name.trim() || existing.name : existing.name,
      category:
        input.category !== undefined ? input.category.trim() || existing.category : existing.category,
      unit: input.unit !== undefined ? input.unit.trim() || existing.unit : existing.unit,
      location:
        input.location !== undefined ? input.location.trim() || existing.location : existing.location,
      minStock:
        input.minStock !== undefined
          ? Math.max(0, Math.floor(Number(input.minStock) || 0))
          : existing.minStock,
      unitCost:
        input.unitCost !== undefined
          ? Math.max(0, Number(input.unitCost) || 0)
          : existing.unitCost,
      updatedAt: new Date().toISOString(),
    };

    this.state.products[idx] = updated;
    this.saveLocalState(this.state);

    if (this.supabase) {
      try {
        await this.supabase
          .from('products')
          .update({
            sku: updated.sku,
            barcode: updated.barcode,
            name: updated.name,
            category: updated.category,
            unit: updated.unit,
            location: updated.location,
            min_stock: updated.minStock,
            unit_cost: updated.unitCost,
            updated_at: updated.updatedAt,
          })
          .eq('id', id);
      } catch (err) {
        console.error('Supabase update error:', err);
      }
    }

    return updated;
  }

  public async deleteProduct(id: string): Promise<boolean> {
    const exists = this.state.products.some((p) => p.id === id);
    if (!exists) return false;
    this.state.products = this.state.products.filter((p) => p.id !== id);
    this.saveLocalState(this.state);

    if (this.supabase) {
      try {
        await this.supabase.from('products').delete().eq('id', id);
      } catch (err) {
        console.error('Supabase delete error:', err);
      }
    }
    return true;
  }

  public async recordMovement(
    input: CreateMovementInput
  ): Promise<{ product: Product; movement: StockMovement }> {
    const idx = this.state.products.findIndex((p) => p.id === input.productId);
    if (idx === -1) {
      throw new Error('ไม่พบรายการสินค้าในระบบ');
    }

    const product = this.state.products[idx];
    const qty = Math.floor(Number(input.quantity));

    if (!Number.isFinite(qty) || qty < 0) {
      throw new Error('จำนวนสินค้าไม่ถูกต้อง');
    }

    const beforeQty = product.quantity;
    let afterQty = beforeQty;
    let deltaQty = qty;

    if (input.type === 'IN') {
      if (qty <= 0) throw new Error('จำนวนรับเข้าต้องมากกว่า 0');
      afterQty = beforeQty + qty;
    } else if (input.type === 'OUT') {
      if (qty <= 0) throw new Error('จำนวนเบิกจ่ายต้องมากกว่า 0');
      if (qty > beforeQty) {
        throw new Error(
          `สต็อกคงเหลือไม่เพียงพอ (คงเหลือ ${beforeQty} ${product.unit}, ต้องการเบิก ${qty} ${product.unit})`
        );
      }
      afterQty = beforeQty - qty;
    } else if (input.type === 'ADJUST') {
      afterQty = qty;
      deltaQty = Math.abs(afterQty - beforeQty);
    }

    const now = new Date().toISOString();
    const updatedProduct: Product = {
      ...product,
      quantity: afterQty,
      updatedAt: now,
    };

    const movement: StockMovement = {
      id: `mov-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      barcode: product.barcode,
      type: input.type,
      quantity: deltaQty,
      beforeQty,
      afterQty,
      staffName: input.staffName?.trim() || 'เจ้าหน้าที่คลังสินค้า',
      reference:
        input.reference?.trim() ||
        `${input.type === 'IN' ? 'RCV' : input.type === 'OUT' ? 'ISS' : 'ADJ'}-${Date.now()
          .toString()
          .slice(-6)}`,
      note: input.note?.trim() || '',
      createdAt: now,
    };

    this.state.products[idx] = updatedProduct;
    this.state.movements.unshift(movement);
    if (this.state.movements.length > 500) {
      this.state.movements = this.state.movements.slice(0, 500);
    }
    this.saveLocalState(this.state);

    if (this.supabase) {
      try {
        await this.supabase
          .from('products')
          .update({ quantity: updatedProduct.quantity, updated_at: updatedProduct.updatedAt })
          .eq('id', updatedProduct.id);

        await this.supabase.from('stock_movements').insert({
          id: movement.id,
          product_id: movement.productId,
          product_name: movement.productName,
          sku: movement.sku,
          barcode: movement.barcode,
          type: movement.type,
          quantity: movement.quantity,
          before_qty: movement.beforeQty,
          after_qty: movement.afterQty,
          staff_name: movement.staffName,
          reference: movement.reference,
          note: movement.note,
          created_at: movement.createdAt,
        });
      } catch (err) {
        console.error('Supabase movement sync error:', err);
      }
    }

    return { product: updatedProduct, movement };
  }
}

export const inventoryStore = new InventoryStore();
