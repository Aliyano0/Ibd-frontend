"use client";

interface StockIndicatorProps {
  stockQuantity: number;
  lowStockThreshold?: number;
  urgentStockThreshold?: number;
  className?: string;
}

export default function StockIndicator({
  stockQuantity,
  lowStockThreshold = 10,
  urgentStockThreshold = 3,
  className = ""
}: StockIndicatorProps) {
  if (stockQuantity === 0) {
    return (
      <div className={`flex items-center gap-2 text-sm ${className}`}>
        <div className="w-2 h-2 rounded-full bg-red-500" />
        <span className="text-red-600 font-medium">Out of Stock</span>
      </div>
    );
  }

  if (stockQuantity <= urgentStockThreshold) {
    return (
      <div className={`flex items-center gap-2 text-sm ${className}`}>
        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-red-600 font-medium">
          Only {stockQuantity} left - Order soon!
        </span>
      </div>
    );
  }

  if (stockQuantity <= lowStockThreshold) {
    return (
      <div className={`flex items-center gap-2 text-sm ${className}`}>
        <div className="w-2 h-2 rounded-full bg-orange-500" />
        <span className="text-orange-600 font-medium">
          Low stock - {stockQuantity} available
        </span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 text-sm ${className}`}>
      <div className="w-2 h-2 rounded-full bg-green-500" />
      <span className="text-green-600">In Stock</span>
    </div>
  );
}
