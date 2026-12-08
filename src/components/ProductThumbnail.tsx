import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductThumbnailProps {
  imageUrl?: string | null;
  name: string;
  sizeClass?: string;
}

export function ProductThumbnail({
  imageUrl,
  name,
  sizeClass = 'w-10 h-10',
}: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    return (
      <div
        className={`${sizeClass} shrink-0 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500`}
        aria-label={name}
      >
        <Package className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-lg object-cover border border-slate-200 bg-slate-100`}
    />
  );
}
