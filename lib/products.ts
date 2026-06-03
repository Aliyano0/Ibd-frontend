import type { Product } from "@/types";




// ── Figma assets ──────────────────────────────────────────────
const IMG_P1 = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P2 = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_P3 = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";
const IMG_CAT = "/homepage/btight-stationery-watercolour-around-blank-frame.jpg";

// ── Unsplash gallery images ───────────────────────────────────
const U_PENCILS   = "https://images.unsplash.com/photo-1589998059171-988d887df646?w=800&fit=crop";
const U_PENS      = "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&fit=crop";
const U_NOTEBOOK  = "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=800&fit=crop";
const U_NOTEBOOK2 = "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&fit=crop";
const U_ART       = "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&fit=crop";
const U_JOURNAL   = "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&fit=crop";
const U_STATIONERY= "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&fit=crop";
const U_DESK      = "https://images.unsplash.com/photo-1505682634904-d7c8d95cdc50?w=800&fit=crop";
const U_WASHI     = "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800&fit=crop";
const U_WRAP      = "https://images.unsplash.com/photo-1512909006721-3d6018887383?w=800&fit=crop";

// ── Shared mock avatars ────────────────────────────────────────
const AV1 = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop&crop=face";
const AV2 = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face";
const AV3 = "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop&crop=face";
const AV4 = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&h=80&fit=crop&crop=face";
const AV5 = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face";

export const PRODUCTS: Product[] = [
  {
    id: 1,
    image: IMG_P2,
    images: [IMG_P2, U_PENCILS, U_STATIONERY, U_DESK],
    name: "Classic Pencil Set",
    price: "Rs. 250",
    priceValue: 250,
    originalPrice: "Rs. 350",
    badge: "Best Seller",
    category: "Stationery",
    rating: 4.8,
    reviewCount: 124,
    inStock: true,
    stockCount: 48,
    tags: ["pencils", "writing"],
    sku: "IBD-ST-001",
    description: "Our Classic Pencil Set is the everyday essential for students, artists, and professionals alike. Each pencil is crafted from sustainably sourced cedar wood, ensuring a smooth, consistent writing experience from tip to eraser. The set includes HB, 2B, and 4B grades so you're covered for everything from note-taking to sketching.",
    details: [
      { label: "Contents",   value: "12 pencils (4× HB, 4× 2B, 4× 4B)" },
      { label: "Material",   value: "Sustainably sourced cedar wood" },
      { label: "Core",       value: "Premium graphite" },
      { label: "Length",     value: "19 cm each" },
      { label: "Eraser",     value: "Latex-free rubber tip" },
      { label: "Packaging",  value: "Recycled kraft paper sleeve" },
    ],
    reviews: [
      { id: 1, author: "Ayesha K.",  avatar: AV1, rating: 5, date: "12 Mar 2024", title: "Perfect for everyday use",     body: "These pencils are smooth and the quality is excellent. I've tried many brands but IBD really stands out. The cedar smell is a bonus!", verified: true },
      { id: 2, author: "Bilal R.",   avatar: AV2, rating: 5, date: "02 Feb 2024", title: "Great for sketching",           body: "The 4B pencils are buttery smooth. Perfect shading. Will definitely order again.", verified: true },
      { id: 3, author: "Sara M.",    avatar: AV3, rating: 4, date: "28 Jan 2024", title: "Good quality, nice packaging",  body: "Really happy with the purchase. The kraft sleeve packaging is a lovely touch. Took off one star only because delivery took longer than expected.", verified: false },
      { id: 4, author: "Omar F.",    avatar: AV4, rating: 5, date: "15 Jan 2024", title: "Bought as a gift — loved it",   body: "Gave this as a birthday gift. The recipient was thrilled. Beautiful presentation.", verified: true },
    ],
  },
  {
    id: 2,
    image: IMG_P1,
    images: [IMG_P1, U_PENS, U_DESK, U_STATIONERY],
    name: "Sketch Pens Pack",
    price: "Rs. 199",
    priceValue: 199,
    category: "Pens",
    rating: 4.5,
    reviewCount: 89,
    inStock: true,
    stockCount: 30,
    tags: ["pens", "art"],
    sku: "IBD-PN-002",
    description: "Vibrant, bleed-resistant sketch pens in 12 rich colours. The fine-tip nibs deliver precise lines ideal for illustration, hand-lettering, and journaling. Water-based ink dries quickly and won't feather on most paper stocks.",
    details: [
      { label: "Count",      value: "12 pens" },
      { label: "Tip Size",   value: "0.4 mm fine tip" },
      { label: "Ink",        value: "Water-based, acid-free" },
      { label: "Cap",        value: "Snap-on, prevents drying" },
      { label: "Barrel",     value: "Ergonomic triangular grip" },
      { label: "Packaging",  value: "Zip pouch included" },
    ],
    reviews: [
      { id: 1, author: "Hina T.",    avatar: AV3, rating: 5, date: "10 Apr 2024", title: "Great colours, smooth lines",   body: "The colours are vibrant and the tips stay fine even after heavy use. Really good value.", verified: true },
      { id: 2, author: "Zaid A.",    avatar: AV5, rating: 4, date: "22 Mar 2024", title: "Nice for journaling",           body: "I use these for bullet journaling and they're perfect. Minimal bleed on 80gsm paper.", verified: true },
      { id: 3, author: "Farah N.",   avatar: AV1, rating: 4, date: "18 Feb 2024", title: "Good but caps can be stiff",    body: "Love the colours but the caps are a bit hard to remove. Overall still a great buy.", verified: false },
    ],
  },
  {
    id: 3,
    image: IMG_P3,
    images: [IMG_P3, U_ART, U_STATIONERY, U_DESK],
    name: "Watercolor Set 24pc",
    price: "Rs. 850",
    priceValue: 850,
    badge: "New",
    category: "Art & Craft",
    rating: 4.9,
    reviewCount: 67,
    inStock: true,
    stockCount: 20,
    tags: ["art", "colors"],
    sku: "IBD-AC-003",
    description: "Professional-grade watercolours in 24 carefully curated pigments. High colour saturation with excellent lightfastness — these paints won't fade over time. Suitable for beginners and experienced artists alike. Comes in a sturdy metal tin with a fold-out palette.",
    details: [
      { label: "Count",       value: "24 half-pans" },
      { label: "Pigment",     value: "Artist-grade, lightfast" },
      { label: "Binder",      value: "Natural gum arabic" },
      { label: "Tin",         value: "Metal, foldout mixing palette" },
      { label: "Brush",       value: "1× round brush included" },
      { label: "Suitable for", value: "All skill levels" },
    ],
    reviews: [
      { id: 1, author: "Nimra J.",   avatar: AV2, rating: 5, date: "01 May 2024", title: "Stunning pigments",             body: "I'm a professional illustrator and these paints have genuinely impressed me. The granulation on the blues is beautiful.", verified: true },
      { id: 2, author: "Ahmed S.",   avatar: AV4, rating: 5, date: "14 Apr 2024", title: "Perfect starter set",          body: "Bought for my daughter who is learning watercolour. She absolutely loves them. Great coverage and easy to reactivate.", verified: true },
      { id: 3, author: "Mariam U.",  avatar: AV1, rating: 5, date: "30 Mar 2024", title: "Best value watercolours",      body: "I've tried sets twice this price that don't perform as well. IBD has nailed it.", verified: true },
    ],
  },
  {
    id: 4,
    image: IMG_CAT,
    images: [IMG_CAT, U_NOTEBOOK, U_NOTEBOOK2, U_JOURNAL],
    name: "Spiral Notebook A5",
    price: "Rs. 320",
    priceValue: 320,
    category: "Notebooks",
    rating: 4.6,
    reviewCount: 203,
    inStock: true,
    stockCount: 75,
    tags: ["notebook", "writing"],
    sku: "IBD-NB-004",
    description: "A workhorse notebook for daily notes, to-do lists, and quick sketches. The spiral binding lets it fold flat completely, and the 120gsm ivory paper is thick enough to handle fountain pens and markers without bleed-through.",
    details: [
      { label: "Size",        value: "A5 (14.8 × 21 cm)" },
      { label: "Pages",       value: "160 pages (80 leaves)" },
      { label: "Paper",       value: "120gsm ivory, acid-free" },
      { label: "Ruling",      value: "Dot grid" },
      { label: "Binding",     value: "Twin-loop spiral, lay-flat" },
      { label: "Cover",       value: "350gsm soft-touch matte" },
    ],
    reviews: [
      { id: 1, author: "Usman Q.",   avatar: AV5, rating: 5, date: "20 May 2024", title: "My go-to notebook",            body: "I've been using this for 6 months and I'm on my 4th one. The paper quality is superb — no ghosting with my TWSBI fountain pen.", verified: true },
      { id: 2, author: "Sana B.",    avatar: AV3, rating: 5, date: "08 May 2024", title: "Perfect for bullet journaling", body: "The dot grid is just right — visible enough to guide but not distracting. Love the ivory tone.", verified: true },
      { id: 3, author: "Kamran H.",  avatar: AV2, rating: 4, date: "02 Apr 2024", title: "Great paper, nice feel",        body: "Solid notebook. My only wish is that it came in A4 size too. But the paper quality justifies the price.", verified: true },
      { id: 4, author: "Rida F.",    avatar: AV1, rating: 4, date: "19 Mar 2024", title: "Good for uni notes",            body: "Been carrying this in my bag every day. Holds up well and the lay-flat spiral makes writing comfortable.", verified: false },
    ],
  },
  {
    id: 5,  image: IMG_P2, images: [IMG_P2, U_PENS, U_DESK], name: "Gel Pen Set — 10pc", price: "Rs. 180", priceValue: 180, badge: "Sale", category: "Pens", rating: 4.3, reviewCount: 156, inStock: true, stockCount: 60, tags: ["pens", "gel"], sku: "IBD-PN-005", description: "Smooth-rolling gel pens in 10 ink colours. The low-viscosity gel formula glides effortlessly and dries in under 2 seconds — perfect for left-handers.", details: [{ label: "Count", value: "10 pens" }, { label: "Tip", value: "0.7 mm medium" }, { label: "Ink", value: "Gel, quick-dry" }], reviews: [{ id: 1, author: "Layla M.", avatar: AV3, rating: 4, date: "11 Apr 2024", title: "Smooth and vibrant", body: "Really enjoy using these. They don't skip and the colours are true.", verified: true }] },
  {
    id: 6,  image: IMG_P1, images: [IMG_P1, U_JOURNAL, U_NOTEBOOK, U_NOTEBOOK2], name: "Handmade Journal", price: "Rs. 650", priceValue: 650, badge: "New", category: "Notebooks", rating: 4.9, reviewCount: 44, inStock: true, stockCount: 12, tags: ["journal", "handmade"], sku: "IBD-NB-006", description: "A lovingly handbound journal using the Coptic stitch method — a technique dating back to the early Christian era. Lays completely flat at any page. Each cover is unique, hand-decorated by our artisan team.", details: [{ label: "Binding", value: "Coptic stitch, hand-sewn" }, { label: "Pages", value: "200 pages, 100gsm" }, { label: "Cover", value: "Hand-decorated hardcover" }, { label: "Size", value: "A5" }], reviews: [{ id: 1, author: "Zara I.", avatar: AV1, rating: 5, date: "05 Jun 2024", title: "Absolute work of art", body: "This journal is stunning. You can tell it's been made with love. Will be ordering more as gifts.", verified: true }] },
  {
    id: 7,  image: IMG_P3, images: [IMG_P3, U_ART, U_STATIONERY], name: "Colour Pencils 48pc", price: "Rs. 420", priceValue: 420, category: "Art & Craft", rating: 4.7, reviewCount: 98, inStock: false, stockCount: 0, tags: ["pencils", "art"], sku: "IBD-AC-007", description: "48 richly pigmented colour pencils in a sturdy tin case. Oil-based core for buttery blending and layering.", details: [{ label: "Count", value: "48 pencils" }, { label: "Core", value: "Oil-based pigment" }, { label: "Case", value: "Metal tin" }], reviews: [{ id: 1, author: "Danish A.", avatar: AV4, rating: 5, date: "14 Feb 2024", title: "Beautiful colours", body: "Rich pigment and very blendable. The tin is a nice touch.", verified: true }] },
  {
    id: 8,  image: IMG_CAT, images: [IMG_CAT, U_DESK, U_STATIONERY], name: "Kraft Envelopes — 50pk", price: "Rs. 290", priceValue: 290, category: "Envelopes", rating: 4.4, reviewCount: 72, inStock: true, stockCount: 90, tags: ["envelopes", "kraft"], sku: "IBD-EN-008", description: "Classic kraft paper envelopes with a self-seal strip. Eco-friendly, made from 100% recycled paper.", details: [{ label: "Count", value: "50 envelopes" }, { label: "Size", value: "C6 (114 × 162 mm)" }, { label: "Paper", value: "90gsm recycled kraft" }], reviews: [{ id: 1, author: "Nadia R.", avatar: AV2, rating: 4, date: "18 Mar 2024", title: "Great for letters", body: "Sturdy and the self-seal works well. Good quantity for the price.", verified: true }] },
  {
    id: 9,  image: IMG_P2, images: [IMG_P2, U_PENS, U_DESK], name: "Premium Fountain Pen", price: "Rs. 1200", priceValue: 1200, originalPrice: "Rs. 1500", badge: "Premium", category: "Pens", rating: 4.8, reviewCount: 33, inStock: true, stockCount: 8, tags: ["pen", "fountain", "premium"], sku: "IBD-PN-009", description: "A heirloom-quality fountain pen with a stainless steel nib. Comfortable resin barrel with a classic design that never goes out of style. Compatible with standard international cartridges and converters.", details: [{ label: "Nib", value: "Stainless steel, Medium" }, { label: "Barrel", value: "Resin" }, { label: "Filling", value: "Cartridge / converter" }, { label: "Ink", value: "1× cartridge included" }], reviews: [{ id: 1, author: "Tahir G.", avatar: AV5, rating: 5, date: "01 Jun 2024", title: "Exceptional value", body: "For the price this pen writes as well as pens costing 3× more. Smooth, consistent flow.", verified: true }] },
  {
    id: 10, image: IMG_P1, images: [IMG_P1, U_DESK, U_STATIONERY], name: "Sticky Notes Set", price: "Rs. 150", priceValue: 150, category: "Stationery", rating: 4.2, reviewCount: 189, inStock: true, stockCount: 120, tags: ["notes", "sticky"], sku: "IBD-ST-010", description: "A vibrant pack of sticky notes in 6 cheerful colours. Strong adhesive that sticks and resticks without leaving residue.", details: [{ label: "Sheets", value: "450 total (6 × 75)" }, { label: "Size", value: "76 × 76 mm" }, { label: "Adhesive", value: "Repositionable" }], reviews: [{ id: 1, author: "Alina S.", avatar: AV3, rating: 4, date: "10 Apr 2024", title: "Good stickies", body: "Bright colours and they stay put. Nothing fancy but exactly what you need.", verified: false }] },
  {
    id: 11, image: IMG_P3, images: [IMG_P3, U_WASHI, U_ART, U_STATIONERY], name: "Washi Tape Bundle", price: "Rs. 380", priceValue: 380, badge: "New", category: "Art & Craft", rating: 4.6, reviewCount: 55, inStock: true, stockCount: 35, tags: ["washi", "decorating"], sku: "IBD-AC-011", description: "8 rolls of premium washi tape in coordinating botanical prints. Semi-transparent, easy to tear, and writes over beautifully — ideal for journaling, gift-wrapping, and scrapbooking.", details: [{ label: "Rolls", value: "8 × 10m rolls" }, { label: "Width", value: "15mm" }, { label: "Material", value: "Washi (Japanese rice paper)" }], reviews: [{ id: 1, author: "Hira Z.", avatar: AV1, rating: 5, date: "22 Apr 2024", title: "Gorgeous patterns", body: "The botanical prints are so pretty. These have elevated my whole journal.", verified: true }] },
  {
    id: 12, image: IMG_CAT, images: [IMG_CAT, U_DESK], name: "Manila Envelopes — 25pk", price: "Rs. 220", priceValue: 220, category: "Envelopes", rating: 4.1, reviewCount: 41, inStock: true, stockCount: 80, tags: ["envelopes", "manila"], sku: "IBD-EN-012", description: "Classic manila envelopes with string-and-button closure. Reusable and sturdy, perfect for documents and submissions.", details: [{ label: "Count", value: "25" }, { label: "Size", value: "A4 (229 × 324 mm)" }, { label: "Closure", value: "String & button" }], reviews: [{ id: 1, author: "Saad K.", avatar: AV2, rating: 4, date: "08 Mar 2024", title: "Sturdy and reliable", body: "Good quality manila envelopes. The string closure is strong.", verified: true }] },
  {
    id: 13, image: IMG_P2, images: [IMG_P2, U_NOTEBOOK, U_JOURNAL, U_NOTEBOOK2], name: "Dot Grid Notebook B5", price: "Rs. 490", priceValue: 490, category: "Notebooks", rating: 4.7, reviewCount: 117, inStock: true, stockCount: 40, tags: ["notebook", "dot grid", "bujo"], sku: "IBD-NB-013", description: "A spacious B5 dot-grid notebook beloved by bullet journalers and planners. Fountain-pen-friendly 100gsm paper with a bookmark ribbon and elastic closure.", details: [{ label: "Size", value: "B5 (17.6 × 25 cm)" }, { label: "Pages", value: "240 pages" }, { label: "Paper", value: "100gsm, fountain-pen friendly" }, { label: "Extras", value: "Ribbon bookmark, elastic band, back pocket" }], reviews: [{ id: 1, author: "Mina T.", avatar: AV4, rating: 5, date: "15 May 2024", title: "My bujo bible", body: "Perfect for bullet journaling. The extra pocket at the back is so useful.", verified: true }] },
  {
    id: 14, image: IMG_P1, images: [IMG_P1, U_DESK], name: "Stapler + 1000 Staples", price: "Rs. 340", priceValue: 340, category: "Office Supplies", rating: 4.5, reviewCount: 88, inStock: true, stockCount: 55, tags: ["stapler", "office"], sku: "IBD-OS-014", description: "A heavy-duty desktop stapler that handles up to 30 sheets. Comes pre-loaded with 26/6 staples plus a bonus box of 1000.", details: [{ label: "Capacity", value: "Up to 30 sheets" }, { label: "Staples", value: "26/6 + 1000 refills" }, { label: "Body", value: "Die-cast metal" }], reviews: [{ id: 1, author: "Asad M.", avatar: AV5, rating: 5, date: "28 Apr 2024", title: "Built like a tank", body: "Been using this for months without a single jam. Solid purchase.", verified: true }] },
  {
    id: 15, image: IMG_P3, images: [IMG_P3, U_ART, U_STATIONERY], name: "Acrylic Paint Set 12pc", price: "Rs. 720", priceValue: 720, badge: "New", category: "Art & Craft", rating: 4.8, reviewCount: 62, inStock: false, stockCount: 0, tags: ["paint", "acrylic"], sku: "IBD-AC-015", description: "Highly pigmented acrylic paints in 12 essential colours. Fast-drying formula suitable for canvas, wood, fabric, and paper. Non-toxic and water-soluble.", details: [{ label: "Count", value: "12 × 20ml tubes" }, { label: "Finish", value: "Semi-gloss" }, { label: "Drying", value: "Fast-drying" }], reviews: [{ id: 1, author: "Roha P.", avatar: AV1, rating: 5, date: "12 Apr 2024", title: "Vibrant and smooth", body: "The pigment is incredible for this price. Works great on canvas.", verified: true }] },
  {
    id: 16, image: IMG_CAT, images: [IMG_CAT, U_DESK, U_STATIONERY], name: "Ruler & Geometry Set", price: "Rs. 210", priceValue: 210, category: "Stationery", rating: 4.3, reviewCount: 134, inStock: true, stockCount: 100, tags: ["ruler", "geometry"], sku: "IBD-ST-016", description: "A complete 8-piece geometry set in a durable zip case — everything you need for technical drawing and school.", details: [{ label: "Pieces", value: "8 (ruler, compass, set squares, protractor, divider)" }, { label: "Case", value: "Zip pouch" }, { label: "Material", value: "Clear acrylic + metal compass" }], reviews: [{ id: 1, author: "Umer J.", avatar: AV2, rating: 4, date: "22 Mar 2024", title: "Good school set", body: "Everything a student needs. Good quality for the price.", verified: false }] },
  {
    id: 17, image: IMG_P2, images: [IMG_P2, U_PENS, U_DESK], name: "Ballpoint Pens — 12pk", price: "Rs. 160", priceValue: 160, badge: "Best Seller", category: "Pens", rating: 4.4, reviewCount: 278, inStock: true, stockCount: 200, tags: ["pens", "ballpoint"], sku: "IBD-PN-017", description: "Smooth, reliable ballpoint pens in black and blue. Smear-proof oil-based ink that works on most surfaces. The classic everyday pen.", details: [{ label: "Count", value: "12 (6 black, 6 blue)" }, { label: "Tip", value: "1.0 mm medium" }, { label: "Ink", value: "Oil-based, smear-proof" }], reviews: [{ id: 1, author: "Farhan S.", avatar: AV3, rating: 5, date: "30 Apr 2024", title: "Simply the best everyday pen", body: "We buy these by the pack for our office. Never skip, always smooth.", verified: true }] },
  {
    id: 18, image: IMG_P1, images: [IMG_P1, U_DESK], name: "Cork Pinboard A3", price: "Rs. 580", priceValue: 580, category: "Office Supplies", rating: 4.6, reviewCount: 49, inStock: true, stockCount: 22, tags: ["pinboard", "cork", "office"], sku: "IBD-OS-018", description: "A natural cork pinboard in an A3 wooden frame. Self-healing cork surface holds pins without crumbling. Great for home offices and study spaces.", details: [{ label: "Size", value: "A3 (30 × 42 cm)" }, { label: "Frame", value: "Natural pine wood" }, { label: "Cork", value: "3mm self-healing natural cork" }], reviews: [{ id: 1, author: "Noor H.", avatar: AV4, rating: 5, date: "10 May 2024", title: "Looks great on the wall", body: "The wood frame is beautiful and the cork is thick. Very happy with this.", verified: true }] },
  {
    id: 19, image: IMG_P3, images: [IMG_P3, U_WRAP, U_DESK], name: "Kraft Gift Wrap Rolls", price: "Rs. 270", priceValue: 270, category: "Gift Wraps", rating: 4.5, reviewCount: 93, inStock: true, stockCount: 65, tags: ["gift", "wrapping", "kraft"], sku: "IBD-GW-019", description: "3 rolls of premium kraft gift wrap — versatile, eco-friendly, and endlessly stylish. Works with any colour ribbon or twine.", details: [{ label: "Rolls", value: "3 × 2m rolls" }, { label: "Width", value: "50 cm" }, { label: "Paper", value: "80gsm kraft" }], reviews: [{ id: 1, author: "Iqra M.", avatar: AV1, rating: 5, date: "18 Apr 2024", title: "Love the natural look", body: "Kraft wrapping always looks elegant. Good length and the paper is thick.", verified: true }] },
  {
    id: 20, image: IMG_CAT, images: [IMG_CAT, U_WRAP, U_ART], name: "Floral Gift Wrap Set", price: "Rs. 350", priceValue: 350, badge: "New", category: "Gift Wraps", rating: 4.7, reviewCount: 61, inStock: true, stockCount: 44, tags: ["gift", "floral"], sku: "IBD-GW-020", description: "A curated gift wrap set featuring 4 botanical floral designs. Each sheet is premium 100gsm printed paper, with matching stickers included.", details: [{ label: "Sheets", value: "8 (2 of each design)" }, { label: "Size", value: "50 × 70 cm each" }, { label: "Extras", value: "16 matching stickers" }], reviews: [{ id: 1, author: "Bushra L.", avatar: AV2, rating: 5, date: "25 Apr 2024", title: "Absolutely gorgeous", body: "The prints are beautiful and the paper quality is excellent. Perfect for gifts.", verified: true }] },
  {
    id: 21, image: IMG_P2, images: [IMG_P2, U_PENS, U_DESK, U_STATIONERY], name: "Calligraphy Pen Set", price: "Rs. 890", priceValue: 890, badge: "Premium", category: "Pens", rating: 4.9, reviewCount: 28, inStock: true, stockCount: 10, tags: ["calligraphy", "pen", "premium"], sku: "IBD-PN-021", description: "A professional calligraphy starter set with 3 pen holders, 6 interchangeable nibs, and 2 ink bottles (black and sepia). Includes a beginner guide booklet.", details: [{ label: "Holders", value: "3 (oblique, straight, flex)" }, { label: "Nibs", value: "6 interchangeable" }, { label: "Ink", value: "2 × 30ml (black + sepia)" }, { label: "Extras", value: "Beginner guide booklet" }], reviews: [{ id: 1, author: "Eman K.", avatar: AV3, rating: 5, date: "02 Jun 2024", title: "Perfect for beginners", body: "I had no calligraphy experience and the guide booklet got me started immediately. The nibs are flexible and responsive.", verified: true }] },
  {
    id: 22, image: IMG_P1, images: [IMG_P1, U_JOURNAL, U_NOTEBOOK, U_NOTEBOOK2], name: "Leather Journal A5", price: "Rs. 950", priceValue: 950, badge: "Premium", category: "Notebooks", rating: 4.8, reviewCount: 37, inStock: true, stockCount: 14, tags: ["journal", "leather", "premium"], sku: "IBD-NB-022", description: "A timeless leather-bound journal that gets better with age. Hand-stitched spine, 200 pages of 120gsm cream paper, and a magnetic clasp closure.", details: [{ label: "Cover", value: "Full-grain leather" }, { label: "Binding", value: "Hand-stitched" }, { label: "Pages", value: "200 pages, 120gsm cream" }, { label: "Closure", value: "Magnetic clasp" }, { label: "Size", value: "A5" }], reviews: [{ id: 1, author: "Wahab G.", avatar: AV5, rating: 5, date: "30 May 2024", title: "Worth every rupee", body: "This is a journal you'll keep for life. The leather has a wonderful smell and the paper is fountain-pen friendly.", verified: true }] },
  {
    id: 23, image: IMG_P3, images: [IMG_P3, U_DESK], name: "Scissors & Tape Bundle", price: "Rs. 195", priceValue: 195, category: "Office Supplies", rating: 4.2, reviewCount: 106, inStock: true, stockCount: 80, tags: ["scissors", "tape", "office"], sku: "IBD-OS-023", description: "A practical bundle of stainless steel scissors and 3 rolls of clear tape. A must-have desk kit.", details: [{ label: "Scissors", value: "21cm stainless steel" }, { label: "Tape", value: "3 × 18mm × 25m rolls" }, { label: "Dispenser", value: "Included" }], reviews: [{ id: 1, author: "Shaira O.", avatar: AV1, rating: 4, date: "14 Mar 2024", title: "Good bundle deal", body: "Scissors are sharp and the tape is strong. Good value for a desk kit.", verified: false }] },
  {
    id: 24, image: IMG_CAT, images: [IMG_CAT, U_ART, U_STATIONERY], name: "Marker Set — 20 Colors", price: "Rs. 560", priceValue: 560, category: "Art & Craft", rating: 4.6, reviewCount: 81, inStock: true, stockCount: 30, tags: ["markers", "art"], sku: "IBD-AC-024", description: "20 dual-tip art markers with a 1mm fine liner and a 5mm chisel tip. Alcohol-based ink for smooth blending and layering. Ideal for illustration and manga.", details: [{ label: "Count", value: "20 markers" }, { label: "Tips", value: "Dual — 1mm fine + 5mm chisel" }, { label: "Ink", value: "Alcohol-based, blendable" }, { label: "Case", value: "Carry case included" }], reviews: [{ id: 1, author: "Rabab T.", avatar: AV2, rating: 5, date: "19 May 2024", title: "Blending is a dream", body: "These blend so smoothly. Comparable to brands 4× the price.", verified: true }] },
];

export const CATEGORIES = [
  "All",
  "Stationery",
  "Notebooks",
  "Pens",
  "Art & Craft",
  "Envelopes",
  "Gift Wraps",
  "Office Supplies",
];

export const PRICE_MAX = 1200;
export const PRODUCTS_PER_PAGE = 9;