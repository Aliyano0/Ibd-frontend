/**
 * Kit lines in the cart (frontend spec 054 FE 5b). Pure helpers: a kit line is a kit plus the options the shopper
 * chose for it, so the same kit with other choices is another line. The server prices every line; nothing here
 * adds up a kit price except the stored-price fallback the cart shows when a quote is not available.
 */
import type { CartKit } from "@/store/useCartStore";
import type {
  KitChoices,
  KitRequest,
  PublicKit,
  PublicKitOption,
  PublicKitPart,
  QuoteKit,
  ServerCartKit,
} from "@/types/kits";

/** The most kits one line may hold (backend rule). To buy more, add the kit again with other choices. */
export const MAX_KITS_PER_LINE = 10;

const PLACEHOLDER_IMAGE = "/placeholder-product.svg";

/** A stable text form of the choices, same as the backend's: order of the parts does not matter. */
export function choicesKey(choices: KitChoices | null | undefined): string {
  return Object.entries(choices ?? {})
    .filter(([, optionId]) => typeof optionId === "string" && optionId.length > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([partId, optionId]) => `${partId}:${optionId}`)
    .join("|");
}

/** One cart line: the kit and its choices. */
export const cartKitKey = (kit: { kitId: string; choices?: KitChoices | null }): string =>
  `${kit.kitId}|${choicesKey(kit.choices)}`;

/** The request lines for the quote, in cart order (a quote line's `index` is the cart line's position). */
export function kitRequests(kits: ReadonlyArray<CartKit>): KitRequest[] {
  return kits.map((kit) => ({
    kitId: kit.kitId,
    quantity: kit.quantity,
    ...(kit.choices && Object.keys(kit.choices).length > 0 ? { choices: kit.choices } : {}),
  }));
}

/** Which kit lines a priced subtotal is for. */
export function kitsKey(
  kits: ReadonlyArray<{ kitId: string; quantity: number; choices?: KitChoices | null }>,
): string {
  return JSON.stringify(kits.map((k) => [k.kitId, choicesKey(k.choices), k.quantity]));
}

/** "Notebook: Ruled" for each part the shopper chose, from the kit page's picks. */
export function choiceLabelsFor(kit: PublicKit, choices: KitChoices): string[] {
  const labels: string[] = [];
  for (const part of kit.parts) {
    const optionId = part.id ? choices[part.id] : undefined;
    const option = optionId ? part.options.find((o) => o.id === optionId) : undefined;
    if (option) labels.push(`${part.productName}: ${optionLabel(option)}`);
  }
  return labels;
}

/** The text an option shows: its attributes ("size: 2x3, color: Red") or its name. */
export function optionLabel(option: Pick<PublicKitOption, "name" | "attributes">): string {
  let attributes: Record<string, unknown> = {};
  try {
    const parsed: unknown =
      typeof option.attributes === "string" ? JSON.parse(option.attributes) : option.attributes;
    if (parsed && typeof parsed === "object") attributes = parsed as Record<string, unknown>;
  } catch {
    attributes = {};
  }
  const text = Object.entries(attributes)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(", ");
  return text || option.name;
}

/** The parts the shopper has to choose an option for. */
export const chosenParts = (kit: PublicKit): PublicKitPart[] =>
  kit.parts.filter((part) => part.shopperChoosesOption && part.id);

/** Every part the shopper chooses has an option picked (and the option is one of the part's). */
export function choicesComplete(kit: PublicKit, choices: KitChoices): boolean {
  return chosenParts(kit).every((part) => {
    const optionId = choices[part.id as string];
    return !!optionId && part.options.some((option) => option.id === optionId);
  });
}

/** The cart line for a kit and its choices. `quantity` is added by the store. */
export function cartKitFrom(kit: PublicKit, choices: KitChoices): Omit<CartKit, "quantity"> {
  const labels = choiceLabelsFor(kit, choices);
  return {
    kitId: kit.id,
    slug: kit.slug,
    name: kit.name,
    image: kit.images[0] ?? PLACEHOLDER_IMAGE,
    price: kit.price,
    ...(Object.keys(choices).length > 0 ? { choices } : {}),
    ...(labels.length > 0 ? { choiceLabels: labels } : {}),
  };
}

/** A line from the account's cart (sign-in merge, checkout resume). */
export function fromServerKit(kit: ServerCartKit): CartKit {
  const choices = kit.choices && Object.keys(kit.choices).length > 0 ? kit.choices : undefined;
  const labels = choices
    ? kit.parts
        .filter((part) => choices[part.partId] && part.variantName)
        .map((part) => `${part.name}: ${part.variantName}`)
    : [];
  return {
    kitId: kit.kitId,
    slug: kit.slug ?? "",
    name: kit.name ?? "Kit",
    image: kit.images[0] ?? PLACEHOLDER_IMAGE,
    price: kit.kitPrice,
    quantity: kit.quantity,
    cartKitId: kit.id,
    ...(choices ? { choices } : {}),
    ...(labels.length > 0 ? { choiceLabels: labels } : {}),
  };
}

/**
 * Sign-in: the browser's kits and the account's kits become one, keeping the larger quantity of a line both have
 * (same rule as products). `needsBackendSync` marks what the account still has to be told.
 */
export function mergeCartKits(
  localKits: ReadonlyArray<CartKit>,
  serverKits: ReadonlyArray<ServerCartKit>,
  /** What the browser held when the account was asked (see `mergeCarts`) */
  askedWith: ReadonlyArray<CartKit> = localKits,
): Array<CartKit & { needsBackendSync: boolean }> {
  const merged = new Map<string, CartKit & { needsBackendSync: boolean }>();
  const heldByServer = new Set(serverKits.map((kit) => cartKitKey(fromServerKit(kit))));
  const askedIds = new Set(askedWith.map((kit) => kit.cartKitId));
  for (const kit of localKits) {
    const key = cartKitKey(kit);
    if (kit.cartKitId && !heldByServer.has(key)) {
      // Bought or removed elsewhere, unless it was saved after we asked
      if (!askedIds.has(kit.cartKitId)) merged.set(key, { ...kit, needsBackendSync: false });
    } else {
      merged.set(key, { ...kit, needsBackendSync: true });
    }
  }
  const asked = new Set(askedWith.map(cartKitKey));
  const now = new Set(localKits.map(cartKitKey));
  for (const serverKit of serverKits) {
    const line = fromServerKit(serverKit);
    if (asked.has(cartKitKey(line)) && !now.has(cartKitKey(line))) continue;
    const local = merged.get(cartKitKey(line));
    const quantity = Math.min(MAX_KITS_PER_LINE, Math.max(local?.quantity ?? 0, line.quantity));
    merged.set(cartKitKey(line), {
      ...line,
      // The shopper's own picture and wording stay when the same line was added here too
      ...(local
        ? { image: local.image, choiceLabels: local.choiceLabels ?? line.choiceLabels }
        : {}),
      quantity,
      needsBackendSync: quantity !== line.quantity,
    });
  }
  return Array.from(merged.values());
}

/**
 * What the cart says about a kit line that cannot be bought as it stands; null when nothing is wrong. Always a whole
 * sentence: the cart puts what to do about it straight after.
 */
export function kitProblem(quoted: QuoteKit | undefined): string | null {
  if (!quoted || quoted.issues.length === 0) return null;
  const message = quoted.issues[0]?.message ?? "This kit is no longer available.";
  return /[.!?]$/.test(message) ? message : `${message}.`;
}
