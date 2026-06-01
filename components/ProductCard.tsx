import Image from "next/image";
import type { Product } from "@/types";

interface ProductCardProps extends Product {}

export default function ProductCard({
  image,
  name,
  price,
  badge,
}: ProductCardProps) {
  return (
    <article className="group bg-white rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl shadow-[0_4px_16px_rgba(0,0,0,0.10)]">
      {/* Badge */}
      {badge && (
        <span className="absolute top-2.5 left-2.5 z-10 bg-ibd-navy text-white font-jaldi font-bold text-[0.68rem] px-2.5 py-0.5 rounded-full uppercase tracking-wide">
          {badge}
        </span>
      )}

      {/* Image */}
      <div className="relative overflow-hidden aspect-4/3 bg-ibd-cream">
        <Image
          src={image}
          alt={name}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        {/* Quick Add overlay */}
        <button className="absolute bottom-0 left-0 right-0 bg-ibd-navy/90 text-white font-jaldi text-sm py-2.5 border-none cursor-pointer translate-y-full group-hover:translate-y-0 transition-transform duration-200 tracking-wide">
          Quick Add
        </button>
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col gap-1 flex-1">
        <h3 className="font-jaldi font-bold text-[0.95rem] text-ibd-dark m-0">
          {name}
        </h3>
        <p className="font-jaldi text-[0.9rem] text-ibd-navy mb-2">{price}</p>
        <button className="mt-auto self-start bg-ibd-light text-ibd-dark font-jaldi font-bold text-[0.8rem] border-none rounded-full px-4 py-1.5 cursor-pointer transition-all duration-200 hover:bg-ibd-navy hover:text-white shadow-sm tracking-wide">
          Add to Cart
        </button>
      </div>
    </article>
  );
}