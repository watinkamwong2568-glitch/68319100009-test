import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';

interface BarcodeDisplayProps {
  value: string;
  size?: number;
}

export function BarcodeDisplay({ value, size = 148 }: BarcodeDisplayProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'SKU', {
      width: size,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  // Deterministic 1D bar pattern derived from code characters for clean label display
  const bars = useMemo(() => {
    const chars = (value || '000000').split('');
    const segments: Array<{ x: number; w: number }> = [];
    let cursor = 4;
    // Start guard
    segments.push({ x: cursor, w: 2 });
    cursor += 4;
    segments.push({ x: cursor, w: 2 });
    cursor += 5;

    chars.forEach((ch, idx) => {
      const code = ch.charCodeAt(0) + idx * 7;
      for (let b = 0; b < 4; b++) {
        const barW = ((code >> b) & 1) === 1 ? 3 : 1.5;
        const gapW = ((code >> (b + 2)) & 1) === 1 ? 3 : 1.5;
        segments.push({ x: cursor, w: barW });
        cursor += barW + gapW;
      }
    });

    // End guard
    segments.push({ x: cursor, w: 2 });
    cursor += 4;
    segments.push({ x: cursor, w: 2 });
    cursor += 6;

    return { segments, width: cursor };
  }, [value]);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="p-2 bg-white border border-slate-200 rounded-lg shrink-0">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR Code ${value}`}
            width={size}
            height={size}
            className="block"
          />
        ) : (
          <div
            style={{ width: size, height: size }}
            className="bg-slate-100 flex items-center justify-center text-xs text-slate-400"
          >
            QR
          </div>
        )}
      </div>

      <div className="flex flex-col items-center justify-center p-3 bg-white border border-slate-200 rounded-lg">
        <svg
          viewBox={`0 0 ${bars.width} 56`}
          className="w-52 h-14"
          role="img"
          aria-label={`Barcode ${value}`}
        >
          <rect width={bars.width} height="56" fill="#ffffff" />
          {bars.segments.map((seg, i) => (
            <rect key={i} x={seg.x} y={4} width={seg.w} height={48} fill="#0f172a" />
          ))}
        </svg>
        <span className="mt-1.5 text-xs font-mono tracking-widest text-slate-800 tabular-nums">
          {value}
        </span>
      </div>
    </div>
  );
}
