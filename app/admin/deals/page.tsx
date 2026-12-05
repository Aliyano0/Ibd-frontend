"use client";

import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  archiveCampaign,
  archiveKit,
  archiveQuantityDeal,
  archiveSale,
  archiveSpendDeal,
  copyCampaign,
  copyKit,
  copyQuantityDeal,
  copySale,
  copySpendDeal,
  getAdminCampaigns,
  getAdminKits,
  getAdminQuantityDeals,
  getAdminSales,
  getAdminSpendDeals,
  switchCampaign,
  switchKit,
  switchQuantityDeal,
  switchSale,
  switchSpendDeal,
} from "@/app/actions/adminDeals";
import { getAdminFeatures } from "@/app/actions/adminFeatures";
import { CampaignForm } from "@/components/admin/deals/CampaignForm";
import { DealCard } from "@/components/admin/deals/DealCard";
import { KitForm } from "@/components/admin/deals/KitForm";
import { QuantityDealForm } from "@/components/admin/deals/QuantityDealForm";
import { SaleForm } from "@/components/admin/deals/SaleForm";
import { SpendDealForm } from "@/components/admin/deals/SpendDealForm";
import {
  DealModal,
  ErrorNote,
  Field,
  StatusBadge,
  Switch,
  inputClass,
} from "@/components/admin/deals/ui";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/currency";
import {
  dealStatus,
  discountLabel,
  formatPkt,
  formatWindow,
  QUANTITY_SCOPE_SHORT,
  slugify,
  spendDealLabel,
  targetsSummary,
  tiersSummary,
  type DealStatus,
} from "@/lib/deals";
import { kitStatus, partsSummary, savingText } from "@/lib/kits";
import type {
  AdminCampaign,
  AdminKit,
  AdminQuantityDeal,
  AdminSale,
  AdminSpendDeal,
} from "@/types/deals";

export const dynamic = "force-dynamic";

type Tab = "campaigns" | "sales" | "quantity" | "spend" | "kits";

/** Which switch in Admin → Features holds each tab's deals back, and what to call it in the notice. */
const TAB_SWITCH: Record<
  Exclude<Tab, "campaigns">,
  { id: string; label: string; plural: string }
> = {
  sales: { id: "timedSales", label: "Timed sales", plural: "sale prices" },
  quantity: { id: "quantityDeals", label: "Quantity deals", plural: "quantity prices" },
  spend: { id: "spendAndSave", label: "Spend and save", plural: "spend and save savings" },
  kits: { id: "kits", label: "Kits", plural: "kits" },
};

type Dialog =
  | { kind: "campaign-form"; campaign: AdminCampaign | null }
  | { kind: "sale-form"; sale: AdminSale | null }
  | { kind: "quantity-form"; deal: AdminQuantityDeal | null }
  | { kind: "spend-form"; deal: AdminSpendDeal | null }
  | { kind: "kit-form"; kit: AdminKit | null }
  | { kind: "kit-copy"; kit: AdminKit }
  | { kind: "kit-archive"; kit: AdminKit }
  | { kind: "campaign-copy"; campaign: AdminCampaign }
  | { kind: "sale-copy"; sale: AdminSale }
  | { kind: "quantity-copy"; deal: AdminQuantityDeal }
  | { kind: "spend-copy"; deal: AdminSpendDeal }
  | { kind: "campaign-archive"; campaign: AdminCampaign }
  | { kind: "sale-archive"; sale: AdminSale }
  | { kind: "quantity-archive"; deal: AdminQuantityDeal }
  | { kind: "spend-archive"; deal: AdminSpendDeal }
  | null;

const rowButton =
  "min-h-11 rounded-lg px-3 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream";

export default function AdminDealsPage() {
  const [tab, setTab] = useState<Tab>("sales");
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [sales, setSales] = useState<AdminSale[]>([]);
  const [quantityDeals, setQuantityDeals] = useState<AdminQuantityDeal[]>([]);
  const [spendDeals, setSpendDeals] = useState<AdminSpendDeal[]>([]);
  const [kits, setKits] = useState<AdminKit[]>([]);
  const [switches, setSwitches] = useState<Record<string, boolean | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const fetchAll = useCallback(
    () =>
      // Each list answers for itself: one with no answer leaves what is shown and says so
      Promise.all([
        answered(getAdminCampaigns(), LOAD_NO_ANSWER),
        answered(getAdminSales(), LOAD_NO_ANSWER),
        answered(getAdminFeatures(), LOAD_NO_ANSWER),
        answered(getAdminQuantityDeals(), LOAD_NO_ANSWER),
        answered(getAdminSpendDeals(), LOAD_NO_ANSWER),
        answered(getAdminKits(), LOAD_NO_ANSWER),
      ]),
    [],
  );

  const apply = useCallback(([c, s, f, q, sp, k]: Awaited<ReturnType<typeof fetchAll>>) => {
    if (c.success && c.data) setCampaigns(c.data.campaigns);
    if (s.success && s.data) setSales(s.data.sales);
    if (q.success && q.data) setQuantityDeals(q.data.quantityDeals);
    if (sp.success && sp.data) setSpendDeals(sp.data.spendDeals);
    if (k.success && k.data) setKits(k.data.kits);
    if (f.success && f.data) {
      const features = f.data.features;
      setSwitches(
        Object.fromEntries(
          Object.values(TAB_SWITCH).map((t) => [
            t.id,
            features.find((x) => x.id === t.id)?.enabled ?? false,
          ]),
        ),
      );
    }
    const failure = [c, s, q, sp, k].find((r) => !r.success);
    setError(failure ? failure.message || "Could not load deals." : "");
    setNow(Date.now());
    setLoading(false);
  }, []);

  /** Reload after a change, so the list is current before any notice is shown. */
  const load = useCallback(async () => apply(await fetchAll()), [apply, fetchAll]);

  useEffect(() => {
    let stale = false;
    fetchAll()
      .then((answers) => !stale && apply(answers))
      .catch(() => {
        if (stale) return;
        setError("Could not load deals.");
        setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [fetchAll, apply]);

  // Statuses follow the clock without a reload.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const campaignById = useMemo(() => new Map(campaigns.map((c) => [c.id, c])), [campaigns]);
  const typeOn = switches.timedSales === true;

  const campaignStatus = (c: AdminCampaign): DealStatus => dealStatus(c, { now, typeOn });
  const statusIn = (
    deal: {
      startsAt: string;
      endsAt: string | null;
      isActive: boolean;
      archivedAt: string | null;
      campaignId: string | null;
    },
    switchId: string,
  ): DealStatus =>
    dealStatus(deal, {
      now,
      typeOn: switches[switchId] === true,
      campaign: deal.campaignId ? (campaignById.get(deal.campaignId) ?? null) : null,
    });
  const saleStatus = (s: AdminSale): DealStatus => statusIn(s, "timedSales");

  const visibleCampaigns = campaigns.filter((c) => showArchived || !c.archivedAt);
  const visibleSales = sales.filter((s) => showArchived || !s.archivedAt);
  const visibleQuantity = quantityDeals.filter((d) => showArchived || !d.archivedAt);
  const visibleSpend = spendDeals.filter((d) => showArchived || !d.archivedAt);
  const visibleKits = kits.filter((k) => showArchived || !k.archivedAt);
  const joinable = campaigns.filter((c) => !c.archivedAt);

  const close = () => setDialog(null);

  const afterSave = async (message: string) => {
    close();
    setError("");
    await load();
    setNotice(message);
  };

  const run = async (
    id: string,
    action: () => Promise<{ success: boolean; message?: string }>,
    done: string,
  ) => {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const answer = await action();
      if (answer.success) {
        await load();
        setNotice(done);
      } else {
        setError(answer.message || "That did not work.");
      }
    } catch {
      setError("That did not work. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  const addLabel = {
    campaigns: "New campaign",
    sales: "New sale",
    quantity: "New quantity deal",
    spend: "New spend and save deal",
    kits: "New kit",
  }[tab];
  const openAdd = () =>
    setDialog(
      {
        campaigns: { kind: "campaign-form", campaign: null },
        sales: { kind: "sale-form", sale: null },
        quantity: { kind: "quantity-form", deal: null },
        spend: { kind: "spend-form", deal: null },
        kits: { kind: "kit-form", kit: null },
      }[tab] as Dialog,
    );
  const tabSwitch = tab === "campaigns" ? null : TAB_SWITCH[tab];
  const tabSwitchOff = tabSwitch !== null && switches[tabSwitch.id] === false;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl text-ibd-dark sm:text-3xl">Deals</h1>
          <p className="mt-1 font-body text-sm text-gray-500">
            Sales, quantity deals, spend and save, kits and campaigns. Times are Pakistan time.
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary min-h-11">
          + {addLabel}
        </button>
      </div>

      {tabSwitchOff && tabSwitch && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 font-body text-sm text-amber-900"
        >
          {tabSwitch.label} are switched off in the shop, so shoppers see none of these{" "}
          {tabSwitch.plural} yet. You can still prepare them here. Switch them on in{" "}
          <Link href="/admin/features" className="font-bold underline">
            Features
          </Link>
          .
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 font-body text-sm text-green-700"
        >
          {notice}
        </div>
      )}
      <ErrorNote message={error} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Deal types"
          className="inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-gray-100 p-1"
        >
          {(
            [
              ["sales", `Sales (${sales.filter((s) => !s.archivedAt).length})`],
              ["quantity", `Quantity (${quantityDeals.filter((d) => !d.archivedAt).length})`],
              ["spend", `Spend and save (${spendDeals.filter((d) => !d.archivedAt).length})`],
              ["kits", `Kits (${kits.filter((k) => !k.archivedAt).length})`],
              ["campaigns", `Campaigns (${campaigns.filter((c) => !c.archivedAt).length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              onClick={() => setTab(id)}
              className={`min-h-10 whitespace-nowrap rounded-lg px-4 font-body text-sm font-bold transition-colors ${
                tab === id
                  ? "bg-white text-ibd-dark shadow-sm"
                  : "text-gray-600 hover:text-ibd-dark"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-body text-sm text-gray-700">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300"
          />
          Show archived
        </label>
      </div>

      {loading ? (
        <AdminCardListSkeleton label="Loading deals" rows={3} />
      ) : tab === "sales" ? (
        <div role="tabpanel" id="panel-sales" aria-labelledby="tab-sales">
          {visibleSales.length === 0 ? (
            <EmptyState
              text="No sales yet."
              hint="A sale takes a percentage or a fixed amount off categories, brands or single products for a set time."
            />
          ) : (
            <ul className="space-y-3">
              {visibleSales.map((sale) => {
                const status = saleStatus(sale);
                const campaign = sale.campaignId ? campaignById.get(sale.campaignId) : undefined;
                const archived = status === "archived";
                return (
                  <li
                    key={sale.id}
                    className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 basis-60">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words font-body text-base font-bold text-ibd-dark">
                            {sale.name}
                          </h2>
                          <StatusBadge status={status} />
                        </div>
                        <p className="mt-1 font-body text-sm text-gray-700">
                          {discountLabel(sale, formatPrice)} · {targetsSummary(sale.targets)} ·
                          reaches {sale.affectedProductCount}{" "}
                          {sale.affectedProductCount === 1 ? "product" : "products"}
                        </p>
                        <p className="mt-0.5 font-body text-xs text-gray-500">
                          {formatWindow(sale.startsAt, sale.endsAt)}
                        </p>
                        {campaign && (
                          <p className="mt-0.5 font-body text-xs text-gray-500">
                            Campaign: {campaign.name}
                          </p>
                        )}
                      </div>
                      {!archived && (
                        <div className="flex items-center">
                          <Switch
                            checked={sale.isActive}
                            disabled={busyId === sale.id}
                            label={`${sale.isActive ? "Switch off" : "Switch on"} ${sale.name}`}
                            onChange={(next) =>
                              void run(
                                sale.id,
                                () => switchSale(sale.id, next),
                                next ? "Sale switched on." : "Sale switched off.",
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                    {!archived && (
                      <div className="mt-2 flex flex-wrap gap-1 border-t border-gray-100 pt-2">
                        <button
                          type="button"
                          className={rowButton}
                          onClick={() => setDialog({ kind: "sale-form", sale })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={rowButton}
                          onClick={() => setDialog({ kind: "sale-copy", sale })}
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          className={`${rowButton} !text-red-600 hover:!bg-red-50`}
                          onClick={() => setDialog({ kind: "sale-archive", sale })}
                        >
                          Archive
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : tab === "quantity" ? (
        <div role="tabpanel" id="panel-quantity" aria-labelledby="tab-quantity">
          {visibleQuantity.length === 0 ? (
            <EmptyState
              text="No quantity deals yet."
              hint="A quantity deal lowers the price per unit when a shopper buys more, such as 3 or more for 10% off."
            />
          ) : (
            <ul className="space-y-3">
              {visibleQuantity.map((deal) => {
                const campaign = deal.campaignId ? campaignById.get(deal.campaignId) : undefined;
                return (
                  <DealCard
                    key={deal.id}
                    name={deal.name}
                    status={statusIn(deal, "quantityDeals")}
                    lines={[
                      `${tiersSummary(deal.tiers, formatPrice)} · ${QUANTITY_SCOPE_SHORT[deal.scope]} · ${targetsSummary(deal.targets)} · reaches ${deal.affectedProductCount} ${deal.affectedProductCount === 1 ? "product" : "products"}`,
                      formatWindow(deal.startsAt, deal.endsAt),
                      ...(campaign ? [`Campaign: ${campaign.name}`] : []),
                    ]}
                    isActive={deal.isActive}
                    busy={busyId === deal.id}
                    onSwitch={(next) =>
                      void run(
                        deal.id,
                        () => switchQuantityDeal(deal.id, next),
                        next ? "Deal switched on." : "Deal switched off.",
                      )
                    }
                    onEdit={() => setDialog({ kind: "quantity-form", deal })}
                    onCopy={() => setDialog({ kind: "quantity-copy", deal })}
                    onArchive={() => setDialog({ kind: "quantity-archive", deal })}
                  />
                );
              })}
            </ul>
          )}
        </div>
      ) : tab === "spend" ? (
        <div role="tabpanel" id="panel-spend" aria-labelledby="tab-spend">
          {visibleSpend.length === 0 ? (
            <EmptyState
              text="No spend and save deals yet."
              hint="A spend and save deal takes money off the order when full-price items reach a minimum, such as Rs. 200 off over Rs. 3,000."
            />
          ) : (
            <ul className="space-y-3">
              {visibleSpend.map((deal) => {
                const campaign = deal.campaignId ? campaignById.get(deal.campaignId) : undefined;
                return (
                  <DealCard
                    key={deal.id}
                    name={deal.name}
                    status={statusIn(deal, "spendAndSave")}
                    lines={[
                      spendDealLabel(deal, formatPrice),
                      formatWindow(deal.startsAt, deal.endsAt),
                      ...(campaign ? [`Campaign: ${campaign.name}`] : []),
                    ]}
                    isActive={deal.isActive}
                    busy={busyId === deal.id}
                    onSwitch={(next) =>
                      void run(
                        deal.id,
                        () => switchSpendDeal(deal.id, next),
                        next ? "Deal switched on." : "Deal switched off.",
                      )
                    }
                    onEdit={() => setDialog({ kind: "spend-form", deal })}
                    onCopy={() => setDialog({ kind: "spend-copy", deal })}
                    onArchive={() => setDialog({ kind: "spend-archive", deal })}
                  />
                );
              })}
            </ul>
          )}
        </div>
      ) : tab === "kits" ? (
        <div role="tabpanel" id="panel-kits" aria-labelledby="tab-kits">
          {visibleKits.length === 0 ? (
            <EmptyState
              text="No kits yet."
              hint="A kit sells a fixed set of products at one price, such as a Class 5 study set. Shoppers can choose a size or colour where you allow it."
            />
          ) : (
            <ul className="space-y-3">
              {visibleKits.map((kit) => {
                const campaign = kit.campaignId ? campaignById.get(kit.campaignId) : undefined;
                const status = kitStatus(kit, {
                  now,
                  typeOn: switches.kits === true,
                  campaign: campaign ?? null,
                });
                return (
                  <DealCard
                    key={kit.id}
                    name={kit.name}
                    status={status}
                    lines={[
                      `${formatPrice(kit.price)} · ${savingText(kit.saving, formatPrice)} · ${
                        kit.available
                          ? `${kit.availableQuantity} ${kit.availableQuantity === 1 ? "kit" : "kits"} in stock`
                          : "not available (stock or a product is off)"
                      }`,
                      partsSummary(kit.parts),
                      `/kits/${kit.slug}${kit.startsAt || kit.endsAt ? ` · ${kitWindow(kit)}` : ""}`,
                      ...(campaign ? [`Campaign: ${campaign.name}`] : []),
                      ...(kit.warnings.length > 0
                        ? [
                            <span key="w" className="font-bold text-amber-800">
                              {kit.warnings.length}{" "}
                              {kit.warnings.length === 1 ? "warning" : "warnings"}:{" "}
                              {kit.warnings[0]}
                            </span>,
                          ]
                        : []),
                    ]}
                    isActive={kit.isActive}
                    busy={busyId === kit.id}
                    onSwitch={(next) =>
                      void run(
                        kit.id,
                        () => switchKit(kit.id, next),
                        next ? "Kit switched on." : "Kit switched off.",
                      )
                    }
                    onEdit={() => setDialog({ kind: "kit-form", kit })}
                    onCopy={() => setDialog({ kind: "kit-copy", kit })}
                    onArchive={() => setDialog({ kind: "kit-archive", kit })}
                  />
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div role="tabpanel" id="panel-campaigns" aria-labelledby="tab-campaigns">
          {visibleCampaigns.length === 0 ? (
            <EmptyState
              text="No campaigns yet."
              hint="A campaign groups sales under one name, page address and homepage banner, such as Back to School."
            />
          ) : (
            <ul className="space-y-3">
              {visibleCampaigns.map((campaign) => {
                const status = campaignStatus(campaign);
                const archived = status === "archived";
                return (
                  <li
                    key={campaign.id}
                    className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 basis-60">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words font-body text-base font-bold text-ibd-dark">
                            {campaign.name}
                          </h2>
                          <StatusBadge status={status} />
                        </div>
                        <p className="mt-1 break-words font-body text-sm text-gray-700 [overflow-wrap:anywhere]">
                          /{campaign.slug} · {campaign.saleCount}{" "}
                          {campaign.saleCount === 1 ? "sale" : "sales"}
                          {campaign.showOnHomepage ? " · homepage banner" : ""}
                        </p>
                        <p className="mt-0.5 font-body text-xs text-gray-500">
                          {formatWindow(campaign.startsAt, campaign.endsAt)}
                        </p>
                      </div>
                      {!archived && (
                        <div className="flex items-center">
                          <Switch
                            checked={campaign.isActive}
                            disabled={busyId === campaign.id}
                            label={`${campaign.isActive ? "Switch off" : "Switch on"} ${campaign.name}`}
                            onChange={(next) =>
                              void run(
                                campaign.id,
                                () => switchCampaign(campaign.id, next),
                                next ? "Campaign switched on." : "Campaign switched off.",
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                    {!archived && (
                      <div className="mt-2 flex flex-wrap gap-1 border-t border-gray-100 pt-2">
                        <button
                          type="button"
                          className={rowButton}
                          onClick={() => setDialog({ kind: "campaign-form", campaign })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={rowButton}
                          onClick={() => setDialog({ kind: "campaign-copy", campaign })}
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          className={`${rowButton} !text-red-600 hover:!bg-red-50`}
                          onClick={() => setDialog({ kind: "campaign-archive", campaign })}
                        >
                          Archive
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {dialog?.kind === "sale-form" && (
        <DealModal title={dialog.sale ? "Edit sale" : "New sale"} onClose={close} wide>
          <SaleForm sale={dialog.sale} campaigns={joinable} onSaved={afterSave} onCancel={close} />
        </DealModal>
      )}
      {dialog?.kind === "quantity-form" && (
        <DealModal
          title={dialog.deal ? "Edit quantity deal" : "New quantity deal"}
          onClose={close}
          wide
        >
          <QuantityDealForm
            deal={dialog.deal}
            campaigns={joinable}
            onSaved={afterSave}
            onCancel={close}
          />
        </DealModal>
      )}
      {dialog?.kind === "spend-form" && (
        <DealModal
          title={dialog.deal ? "Edit spend and save deal" : "New spend and save deal"}
          onClose={close}
          wide
        >
          <SpendDealForm
            deal={dialog.deal}
            campaigns={joinable}
            onSaved={afterSave}
            onCancel={close}
          />
        </DealModal>
      )}
      {dialog?.kind === "kit-form" && (
        <DealModal title={dialog.kit ? "Edit kit" : "New kit"} onClose={close} wide>
          <KitForm kit={dialog.kit} campaigns={joinable} onSaved={afterSave} onCancel={close} />
        </DealModal>
      )}
      {dialog?.kind === "campaign-form" && (
        <DealModal title={dialog.campaign ? "Edit campaign" : "New campaign"} onClose={close}>
          <CampaignForm campaign={dialog.campaign} onSaved={afterSave} onCancel={close} />
        </DealModal>
      )}
      {dialog?.kind === "sale-copy" && (
        <CopyDialog
          title="Copy sale"
          note="The copy is switched off and outside any campaign. Set its dates next."
          initialName={`${dialog.sale.name} (copy)`}
          withSlug={false}
          onCancel={close}
          onCopy={async ({ name }) => {
            const answer = await copySale(dialog.sale.id, { name });
            if (answer.success && answer.data) {
              await load();
              setNotice("Sale copied. Review its dates and switch it on when ready.");
              setDialog({ kind: "sale-form", sale: answer.data.sale });
            }
            return answer;
          }}
        />
      )}
      {dialog?.kind === "quantity-copy" && (
        <CopyDialog
          title="Copy quantity deal"
          note="The copy is switched off and outside any campaign. Set its dates next."
          initialName={`${dialog.deal.name} (copy)`}
          withSlug={false}
          onCancel={close}
          onCopy={async ({ name }) => {
            const answer = await copyQuantityDeal(dialog.deal.id, { name });
            if (answer.success && answer.data) {
              await load();
              setNotice("Deal copied. Review its dates and switch it on when ready.");
              setDialog({ kind: "quantity-form", deal: answer.data.quantityDeal });
            }
            return answer;
          }}
        />
      )}
      {dialog?.kind === "spend-copy" && (
        <CopyDialog
          title="Copy spend and save deal"
          note="The copy is switched off and outside any campaign. Set its dates next."
          initialName={`${dialog.deal.name} (copy)`}
          withSlug={false}
          onCancel={close}
          onCopy={async ({ name }) => {
            const answer = await copySpendDeal(dialog.deal.id, { name });
            if (answer.success && answer.data) {
              await load();
              setNotice("Deal copied. Review its dates and switch it on when ready.");
              setDialog({ kind: "spend-form", deal: answer.data.spendDeal });
            }
            return answer;
          }}
        />
      )}
      {dialog?.kind === "kit-copy" && (
        <CopyDialog
          title="Copy kit"
          note="The copy is switched off and outside any campaign; its products and pictures are copied. Check its price and dates next."
          initialName={`${dialog.kit.name} (copy)`}
          withSlug
          onCancel={close}
          onCopy={async ({ name, slug }) => {
            const answer = await copyKit(dialog.kit.id, { name, slug });
            if (answer.success && answer.data) {
              await load();
              setNotice("Kit copied. Review it and switch it on when ready.");
              setDialog({ kind: "kit-form", kit: answer.data.kit });
            }
            return answer;
          }}
        />
      )}
      {dialog?.kind === "campaign-copy" && (
        <CopyDialog
          title="Copy campaign"
          note="The copy is switched off and off the homepage. Its dates stay as they are, so set the new ones next."
          initialName={`${dialog.campaign.name} (copy)`}
          withSlug
          onCancel={close}
          onCopy={async ({ name, slug }) => {
            const answer = await copyCampaign(dialog.campaign.id, { name, slug });
            if (answer.success && answer.data) {
              await load();
              setNotice("Campaign copied. Set its dates, then switch it on.");
              setDialog({ kind: "campaign-form", campaign: answer.data.campaign });
            }
            return answer;
          }}
        />
      )}
      <ConfirmDialog
        open={
          dialog?.kind === "sale-archive" ||
          dialog?.kind === "campaign-archive" ||
          dialog?.kind === "quantity-archive" ||
          dialog?.kind === "spend-archive" ||
          dialog?.kind === "kit-archive"
        }
        title={
          dialog?.kind === "campaign-archive"
            ? "Archive this campaign?"
            : dialog?.kind === "sale-archive"
              ? "Archive this sale?"
              : dialog?.kind === "kit-archive"
                ? "Archive this kit?"
                : "Archive this deal?"
        }
        message={
          dialog?.kind === "campaign-archive"
            ? `"${dialog.campaign.name}" stops being live and its sales stop with it. Past orders keep their deal names. You can still copy it for next time.`
            : dialog?.kind === "sale-archive"
              ? `"${dialog.sale.name}" stops being live. Past orders keep their deal names. You can still copy it for next time.`
              : dialog?.kind === "kit-archive"
                ? `"${dialog.kit.name}" stops being sold and leaves shoppers' carts as unavailable. Past orders keep the kit's name. A kit is never deleted; you can still copy it for next time.`
                : dialog?.kind === "quantity-archive" || dialog?.kind === "spend-archive"
                  ? `"${dialog.deal.name}" stops being live. Past orders keep their deal names. You can still copy it for next time.`
                  : ""
        }
        confirmLabel="Archive"
        tone="red"
        busy={busyId !== null}
        onCancel={close}
        onConfirm={() => {
          if (dialog?.kind === "sale-archive") {
            const { sale } = dialog;
            close();
            void run(sale.id, () => archiveSale(sale.id), "Sale archived.");
          } else if (dialog?.kind === "quantity-archive") {
            const { deal } = dialog;
            close();
            void run(deal.id, () => archiveQuantityDeal(deal.id), "Deal archived.");
          } else if (dialog?.kind === "spend-archive") {
            const { deal } = dialog;
            close();
            void run(deal.id, () => archiveSpendDeal(deal.id), "Deal archived.");
          } else if (dialog?.kind === "kit-archive") {
            const { kit } = dialog;
            close();
            void run(kit.id, () => archiveKit(kit.id), "Kit archived.");
          } else if (dialog?.kind === "campaign-archive") {
            const { campaign } = dialog;
            close();
            void run(campaign.id, () => archiveCampaign(campaign.id), "Campaign archived.");
          }
        }}
      />
    </div>
  );
}

/** "From 15 Apr 2026, 12:00 am" / "until …" / both, for a kit whose start and end are both optional. */
function kitWindow(kit: AdminKit): string {
  if (kit.startsAt && kit.endsAt) return formatWindow(kit.startsAt, kit.endsAt);
  if (kit.startsAt) return `From ${formatPkt(kit.startsAt)}, no end date`;
  return `Until ${formatPkt(kit.endsAt)}`;
}

function EmptyState({ text, hint }: { text: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center sm:p-12">
      <p className="font-body font-bold text-ibd-dark">{text}</p>
      <p className="mx-auto mt-1 max-w-md font-body text-sm text-gray-500">{hint}</p>
    </div>
  );
}

/** Name (and page address, for a campaign) for a copy. */
function CopyDialog({
  title,
  note,
  initialName,
  withSlug,
  onCancel,
  onCopy,
}: {
  title: string;
  note: string;
  initialName: string;
  withSlug: boolean;
  onCancel: () => void;
  onCopy: (data: { name: string; slug: string }) => Promise<{ success: boolean; message?: string }>;
}) {
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(slugify(initialName));
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!name.trim()) {
      setError("Give the copy a name.");
      return;
    }
    if (withSlug && !slug) {
      setError("Enter a page address.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const answer = await onCopy({ name: name.trim(), slug });
      if (!answer.success) setError(answer.message || "Could not copy.");
    } catch {
      setError("Could not copy. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DealModal title={title} onClose={onCancel}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="space-y-4 p-4 sm:p-6"
      >
        <p className="font-body text-sm text-gray-600">{note}</p>
        <Field label="Name" htmlFor="copy-name">
          <input
            id="copy-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (withSlug && !slugTouched) setSlug(slugify(e.target.value));
            }}
            maxLength={120}
            className={inputClass}
          />
        </Field>
        {withSlug && (
          <Field label="Page address" htmlFor="copy-slug">
            <input
              id="copy-slug"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase());
                setSlugTouched(true);
              }}
              maxLength={80}
              className={inputClass}
            />
          </Field>
        )}
        <ErrorNote message={error} />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-xl border border-gray-200 px-5 font-body text-sm font-bold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="btn-primary min-h-11 disabled:opacity-50"
          >
            {busy ? "Copying…" : "Copy"}
          </button>
        </div>
      </form>
    </DealModal>
  );
}
