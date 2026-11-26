import Image from "next/image";
import Link from "next/link";
import { categoryPath } from "@/lib/collections";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  FileText,
  GraduationCap,
  LayoutGrid,
  Library,
  Palette,
  Paperclip,
  Pencil,
  Tag,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/types/api";

/**
 * Quick category row (spec 043 D7) — small square tiles right under the hero.
 * A visual shortcut to the top-level categories; the header bar keeps the full tree.
 * Tiles use a consistent icon per category until the category has an `imageUrl`
 * (backend spec 045 Part B), then they show its photo.
 */
const MAX_TILES = 9;

const ICON_RULES: Array<[RegExp, LucideIcon]> = [
  [/notebook|register|journal|diary/i, BookOpen],
  [/writ|\bpens?\b|pencil|marker/i, Pencil],
  [/\bart\b|draw|paint|craft|sketch/i, Palette],
  [/school|student|geometry|exam/i, GraduationCap],
  [/office|desk|stapl/i, Briefcase],
  [/adhesive|tape|glue|clip|fasten/i, Paperclip],
  [/paper|print|copy|file|folder/i, FileText],
  [/book|read|library/i, Library],
];

function iconFor(name: string): LucideIcon {
  for (const [pattern, Icon] of ICON_RULES) if (pattern.test(name)) return Icon;
  return Tag;
}

const tileLabel =
  "font-body line-clamp-2 text-center text-[13px] font-medium leading-tight text-ibd-dark";
const tileBox =
  "flex h-19 w-19 items-center justify-center overflow-hidden rounded-[18px] bg-ibd-light text-ibd-navy transition-colors duration-200 group-hover:bg-ibd-navy group-hover:text-white";
const tileLink =
  "group flex w-22 flex-col items-center gap-2 rounded-2xl p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy";

export default function QuickCategoryRow({ categories }: { categories: Category[] }) {
  const top = categories
    .filter((c) => c.isActive)
    .sort(
      (a, b) =>
        (a.displayOrder ?? a.order ?? 0) - (b.displayOrder ?? b.order ?? 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, MAX_TILES);

  if (top.length === 0) return null;

  return (
    <section
      id="categories"
      aria-labelledby="quick-categories-heading"
      className="relative scroll-mt-24 bg-white py-6 md:py-8"
    >
      <div className="mx-auto max-w-300 px-6">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="quick-categories-heading"
            className="font-body text-base font-bold tracking-normal text-ibd-dark"
          >
            Shop by category
          </h2>
          <Link
            href="/products"
            className="font-body inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ibd-navy hover:text-ibd-dark"
          >
            All categories <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="relative">
          {/* 10 tiles need ~950 px, so the row scrolls below xl and spreads out from xl up */}
          <ul className="category-scroll -mx-6 flex snap-x gap-2 overflow-x-auto px-6 pb-1 xl:mx-0 xl:justify-between xl:overflow-visible xl:px-0">
            {top.map((c) => {
              const Icon = iconFor(c.name);
              return (
                <li key={c.id} className="shrink-0 snap-start">
                  <Link href={categoryPath(c.name)} className={tileLink}>
                    <span className={tileBox}>
                      {c.imageUrl ? (
                        <Image
                          src={c.imageUrl}
                          alt=""
                          width={76}
                          height={76}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Icon className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
                      )}
                    </span>
                    <span className={tileLabel}>{c.name}</span>
                  </Link>
                </li>
              );
            })}
            <li className="shrink-0 snap-start">
              <Link href="/products" className={tileLink}>
                <span className={tileBox}>
                  <LayoutGrid className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <span className={tileLabel}>All products</span>
              </Link>
            </li>
          </ul>
          {/* Below xl: soft fade on the right edge hints that the row scrolls */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 bottom-0 top-0 w-10 bg-linear-to-l from-white to-transparent xl:hidden"
          />
        </div>
      </div>
    </section>
  );
}
