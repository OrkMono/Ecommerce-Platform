import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Star, ShoppingCart } from "lucide-react";
import { useTranslation } from "@/lib/useTranslation";
import { useCurrency } from "@/lib/useCurrency";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  onAddToCart?: (productId: number) => void;
}

export default function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const t = useTranslation();
  const { format } = useCurrency();
  const stars = Array.from({ length: 5 }, (_, i) => i < Math.round(product.rating));
  const listPrice = product.price * 1.15;
  const fallbackUrl = `https://picsum.photos/seed/${product.id}/400/300`;
  const [imageSrc, setImageSrc] = useState(product.image_url || fallbackUrl);

  return (
    <div className="card group flex h-full flex-col border border-slate-200 bg-white/95 p-3 hover:-translate-y-0.5 hover:shadow-xl">
      <Link href={`/products/${product.id}`} className="block overflow-hidden rounded-xl">
        <div className="relative w-full bg-slate-100" style={{ aspectRatio: "1" }}>
          <Image
            src={imageSrc}
            alt={product.name}
            fill
            className="object-contain p-2 transition-transform duration-300 group-hover:scale-110"
            onError={() => {
              if (imageSrc !== fallbackUrl) setImageSrc(fallbackUrl);
            }}
          />
          {product.stock === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <span className="bg-rose-600 px-2 py-1 text-xs font-bold text-white">
                {t.outOfStock}
              </span>
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-2">
        <Link href={`/products/${product.id}`} className="transition-colors hover:text-cyan-700">
          <h3 className="mb-2 line-clamp-2 text-sm font-semibold leading-tight text-slate-800">
            {product.name}
          </h3>
        </Link>

        <div className="mb-1 flex items-center gap-0.5">
          {stars.map((filled, i) => (
            <Star
              key={i}
              size={14}
              className={filled ? "fill-cyan-500 text-cyan-500" : "text-slate-300"}
            />
          ))}
          <span className="ml-1 text-xs text-slate-600">({product.total_reviews})</span>
        </div>

        <div className="mb-2 space-y-0.5">
          <div className="flex items-end gap-2">
            <span className="text-lg font-bold text-slate-900">
              {format(product.price)}
            </span>
            <span className="text-xs text-slate-400 line-through">{format(listPrice)}</span>
          </div>
          <p className="text-[11px] text-slate-500">{t.inStock}</p>
        </div>

        <div className="mb-2 rounded-md bg-cyan-50 px-2 py-1 text-xs text-cyan-700">{t.freeDelivery}</div>

        <button
          onClick={() => onAddToCart?.(product.id)}
          disabled={product.stock === 0}
          className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl border border-shopwave-sky bg-shopwave-sky py-2 text-sm font-bold text-white transition-colors hover:bg-shopwave-skyDeep disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ShoppingCart size={14} />
          {t.addToCart}
        </button>
      </div>
    </div>
  );
}
