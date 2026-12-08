import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveStaff,
  CreateMovementInput,
  CreateProductInput,
  Product,
  StockMovement,
  UpdateProductInput,
  WsServerMessage,
} from '../types/inventory';

const STAFF_STORAGE_KEY = 'klangsync_staff_name';

export function useInventorySync() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [activeStaff, setActiveStaff] = useState<ActiveStaff[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentlyUpdatedIds, setRecentlyUpdatedIds] = useState<Record<string, number>>({});
  const [lastLiveEvent, setLastLiveEvent] = useState<string | null>(null);

  const [staffName, setStaffNameState] = useState<string>(() => {
    try {
      return localStorage.getItem(STAFF_STORAGE_KEY) || 'สมชาย (ฝ่ายคลัง)';
    } catch {
      return 'สมชาย (ฝ่ายคลัง)';
    }
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const staffNameRef = useRef(staffName);
  staffNameRef.current = staffName;

  const markRecentlyUpdated = useCallback((productId: string) => {
    const stamp = Date.now();
    setRecentlyUpdatedIds((prev) => ({ ...prev, [productId]: stamp }));
    window.setTimeout(() => {
      setRecentlyUpdatedIds((prev) => {
        if (prev[productId] !== stamp) return prev;
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    }, 2400);
  }, []);

  const setStaffName = useCallback((name: string) => {
    const trimmed = name.trim() || 'เจ้าหน้าที่คลังสินค้า';
    setStaffNameState(trimmed);
    try {
      localStorage.setItem(STAFF_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage errors
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'presence:identify', staffName: trimmed }));
    }
  }, []);

  const fetchInitialHttp = useCallback(async () => {
    try {
      const res = await fetch('/api/inventory');
      if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูลคลังสินค้าได้');
      const data = (await res.json()) as {
        products: Product[];
        movements: StockMovement[];
      };
      setProducts(data.products);
      setMovements(data.movements);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialHttp();

    let isUnmounted = false;
    let attempt = 0;

    const connect = () => {
      if (isUnmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'presence:identify',
            staffName: staffNameRef.current,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as WsServerMessage;
          switch (msg.type) {
            case 'init': {
              setProducts(msg.payload.products);
              setMovements(msg.payload.movements);
              setActiveStaff(msg.payload.activeStaff);
              setIsLoading(false);
              setError(null);
              break;
            }
            case 'presence:update': {
              setActiveStaff(msg.payload.activeStaff);
              break;
            }
            case 'product:created': {
              const { product, movement } = msg.payload;
              setProducts((prev) => {
                if (prev.some((p) => p.id === product.id)) return prev;
                return [product, ...prev];
              });
              if (movement) {
                setMovements((prev) => {
                  if (prev.some((m) => m.id === movement.id)) return prev;
                  return [movement, ...prev];
                });
              }
              markRecentlyUpdated(product.id);
              setLastLiveEvent(`เพิ่มสินค้าใหม่: ${product.name}`);
              break;
            }
            case 'product:updated': {
              const { product } = msg.payload;
              setProducts((prev) =>
                prev.map((p) => (p.id === product.id ? product : p))
              );
              markRecentlyUpdated(product.id);
              setLastLiveEvent(`อัปเดตข้อมูล: ${product.name}`);
              break;
            }
            case 'product:deleted': {
              setProducts((prev) => prev.filter((p) => p.id !== msg.payload.id));
              break;
            }
            case 'stock:moved': {
              const { product, movement } = msg.payload;
              setProducts((prev) =>
                prev.map((p) => (p.id === product.id ? product : p))
              );
              setMovements((prev) => {
                if (prev.some((m) => m.id === movement.id)) return prev;
                return [movement, ...prev];
              });
              markRecentlyUpdated(product.id);
              const actionText =
                movement.type === 'IN'
                  ? 'รับเข้า'
                  : movement.type === 'OUT'
                    ? 'เบิกจ่าย'
                    : 'ปรับยอด';
              setLastLiveEvent(
                `${movement.staffName} ${actionText} ${product.name} (${movement.afterQty} ${product.unit})`
              );
              break;
            }
          }
        } catch {
          // Ignore malformed ws messages
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (isUnmounted) return;
        const delay = Math.min(5000, 600 * Math.pow(1.5, attempt));
        attempt += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [fetchInitialHttp, markRecentlyUpdated]);

  const createProduct = useCallback(async (input: CreateProductInput) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, staffName: input.staffName || staffNameRef.current }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ไม่สามารถเพิ่มสินค้าได้');
    return data as { product: Product; movement?: StockMovement };
  }, []);

  const updateProduct = useCallback(async (id: string, input: UpdateProductInput) => {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ไม่สามารถแก้ไขข้อมูลสินค้าได้');
    return data as { product: Product };
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ไม่สามารถลบสินค้าได้');
  }, []);

  const recordMovement = useCallback(async (input: Omit<CreateMovementInput, 'staffName'> & { staffName?: string }) => {
    const res = await fetch('/api/movements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...input,
        staffName: input.staffName?.trim() || staffNameRef.current,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'ไม่สามารถบันทึกการเคลื่อนไหวสต็อกได้');
    return data as { product: Product; movement: StockMovement };
  }, []);

  const lookupByCode = useCallback(async (code: string): Promise<Product | null> => {
    const trimmed = code.trim();
    if (!trimmed) return null;
    const res = await fetch(`/api/products/lookup?code=${encodeURIComponent(trimmed)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { product: Product };
    return data.product;
  }, []);

  return {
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
    refresh: fetchInitialHttp,
  };
}
