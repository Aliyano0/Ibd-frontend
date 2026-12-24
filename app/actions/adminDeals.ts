"use server";

import { authWithToken } from "@/auth";
import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { backendFetch } from "@/lib/backend-fetch";
import type { ApiResponse } from "@/types/api";
import type {
  AdminCampaign,
  AdminKit,
  AdminQuantityDeal,
  AdminSale,
  AdminSpendDeal,
  CampaignInput,
  KitInput,
  KitPreview,
  QuantityDealInput,
  QuantityDealPreview,
  SaleInput,
  SalePreview,
  SpendDealInput,
  SpendDealPreview,
} from "@/types/deals";

/**
 * Admin → Deals: campaigns and timed sales (frontend spec 054 FE 1, backend spec 057).
 *
 * Every call needs an admin token. The API decides all prices and checks every rule (dates inside the campaign,
 * value ranges, unique and reserved slugs); these actions only carry the request and hand back its message.
 */

async function call<T>(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  body?: unknown,
): Promise<ApiResponse<T>> {
  try {
    return await apiClient<T>(endpoint, {
      method,
      requireAuth: true,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error: unknown) {
    const e = handleApiError(error);
    return { success: false, message: e.message, error: e.error, data: undefined };
  }
}

const id = encodeURIComponent;

// ─── Campaigns ───────────────────────────────────────────────────────────

export async function getAdminCampaigns(): Promise<ApiResponse<{ campaigns: AdminCampaign[] }>> {
  return call("/admin/campaigns");
}

export async function createCampaign(
  data: CampaignInput,
): Promise<ApiResponse<{ campaign: AdminCampaign }>> {
  return call("/admin/campaigns", "POST", data);
}

export async function updateCampaign(
  campaignId: string,
  data: Partial<CampaignInput>,
): Promise<ApiResponse<{ campaign: AdminCampaign }>> {
  return call(`/admin/campaigns/${id(campaignId)}`, "PUT", data);
}

export async function switchCampaign(
  campaignId: string,
  isActive: boolean,
): Promise<ApiResponse<{ campaign: AdminCampaign }>> {
  return call(`/admin/campaigns/${id(campaignId)}/switch`, "PATCH", { isActive });
}

export async function archiveCampaign(campaignId: string): Promise<ApiResponse<null>> {
  return call(`/admin/campaigns/${id(campaignId)}`, "DELETE");
}

/** Copies a campaign switched off and off the homepage; the dates stay, so edit them next. */
export async function copyCampaign(
  campaignId: string,
  data: { name: string; slug: string },
): Promise<ApiResponse<{ campaign: AdminCampaign }>> {
  return call(`/admin/campaigns/${id(campaignId)}/copy`, "POST", data);
}

// ─── Sales ───────────────────────────────────────────────────────────────

export async function getAdminSales(): Promise<ApiResponse<{ sales: AdminSale[] }>> {
  return call("/admin/sales");
}

export async function createSale(data: SaleInput): Promise<ApiResponse<{ sale: AdminSale }>> {
  return call("/admin/sales", "POST", data);
}

export async function updateSale(
  saleId: string,
  data: Partial<SaleInput>,
): Promise<ApiResponse<{ sale: AdminSale }>> {
  return call(`/admin/sales/${id(saleId)}`, "PUT", data);
}

export async function switchSale(
  saleId: string,
  isActive: boolean,
): Promise<ApiResponse<{ sale: AdminSale }>> {
  return call(`/admin/sales/${id(saleId)}/switch`, "PATCH", { isActive });
}

export async function archiveSale(saleId: string): Promise<ApiResponse<null>> {
  return call(`/admin/sales/${id(saleId)}`, "DELETE");
}

/** Copies a sale switched off and outside any campaign. */
export async function copySale(
  saleId: string,
  data: { name: string },
): Promise<ApiResponse<{ sale: AdminSale }>> {
  return call(`/admin/sales/${id(saleId)}/copy`, "POST", data);
}

/** What a sale would do (affected products, old and new prices, skipped items, overlaps). Saves nothing. */
export async function previewSale(data: SaleInput): Promise<ApiResponse<{ preview: SalePreview }>> {
  return call("/admin/sales/preview", "POST", data);
}

/**
 * Upload a campaign hero image (frontend spec 054 FE 3). The API sends it to Cloudinary and hands back the address,
 * which the campaign form then saves like any typed address. Multipart, so it is a raw call like the product photos.
 */
export async function uploadCampaignHero(
  formData: FormData,
): Promise<ApiResponse<{ url: string; width: number; height: number }>> {
  try {
    const token = (await authWithToken())?.accessToken;
    if (!token) {
      return {
        success: false,
        message: "Please sign in again.",
        error: { code: "UNAUTHORIZED" },
        data: undefined,
      };
    }
    const response = await backendFetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"}/admin/campaigns/hero-image`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData },
    );
    const body = await response.json();
    if (!response.ok) {
      return {
        success: false,
        message: body.message || "The image could not be uploaded.",
        error: body.error,
        data: undefined,
      };
    }
    return { success: true, message: body.message || "Image uploaded", data: body.data };
  } catch (error: unknown) {
    const e = handleApiError(error);
    return { success: false, message: e.message, error: e.error, data: undefined };
  }
}

// ─── Quantity deals (FE 4) ───────────────────────────────────────────────

export async function getAdminQuantityDeals(): Promise<
  ApiResponse<{ quantityDeals: AdminQuantityDeal[] }>
> {
  return call("/admin/quantity-deals");
}

export async function createQuantityDeal(
  data: QuantityDealInput,
): Promise<ApiResponse<{ quantityDeal: AdminQuantityDeal }>> {
  return call("/admin/quantity-deals", "POST", data);
}

export async function updateQuantityDeal(
  dealId: string,
  data: Partial<QuantityDealInput>,
): Promise<ApiResponse<{ quantityDeal: AdminQuantityDeal }>> {
  return call(`/admin/quantity-deals/${id(dealId)}`, "PUT", data);
}

export async function switchQuantityDeal(
  dealId: string,
  isActive: boolean,
): Promise<ApiResponse<{ quantityDeal: AdminQuantityDeal }>> {
  return call(`/admin/quantity-deals/${id(dealId)}/switch`, "PATCH", { isActive });
}

export async function archiveQuantityDeal(dealId: string): Promise<ApiResponse<null>> {
  return call(`/admin/quantity-deals/${id(dealId)}`, "DELETE");
}

/** Copies a quantity deal switched off and outside any campaign. */
export async function copyQuantityDeal(
  dealId: string,
  data: { name: string },
): Promise<ApiResponse<{ quantityDeal: AdminQuantityDeal }>> {
  return call(`/admin/quantity-deals/${id(dealId)}/copy`, "POST", data);
}

/** What a quantity deal would do (tier prices per product, skipped items, overlaps, warnings). Saves nothing. */
export async function previewQuantityDeal(
  data: QuantityDealInput,
): Promise<ApiResponse<{ preview: QuantityDealPreview }>> {
  return call("/admin/quantity-deals/preview", "POST", data);
}

// ─── Spend and save (FE 4) ───────────────────────────────────────────────

export async function getAdminSpendDeals(): Promise<ApiResponse<{ spendDeals: AdminSpendDeal[] }>> {
  return call("/admin/spend-deals");
}

export async function createSpendDeal(
  data: SpendDealInput,
): Promise<ApiResponse<{ spendDeal: AdminSpendDeal }>> {
  return call("/admin/spend-deals", "POST", data);
}

export async function updateSpendDeal(
  dealId: string,
  data: Partial<SpendDealInput>,
): Promise<ApiResponse<{ spendDeal: AdminSpendDeal }>> {
  return call(`/admin/spend-deals/${id(dealId)}`, "PUT", data);
}

export async function switchSpendDeal(
  dealId: string,
  isActive: boolean,
): Promise<ApiResponse<{ spendDeal: AdminSpendDeal }>> {
  return call(`/admin/spend-deals/${id(dealId)}/switch`, "PATCH", { isActive });
}

export async function archiveSpendDeal(dealId: string): Promise<ApiResponse<null>> {
  return call(`/admin/spend-deals/${id(dealId)}`, "DELETE");
}

/** Copies a spend and save deal switched off and outside any campaign. */
export async function copySpendDeal(
  dealId: string,
  data: { name: string },
): Promise<ApiResponse<{ spendDeal: AdminSpendDeal }>> {
  return call(`/admin/spend-deals/${id(dealId)}/copy`, "POST", data);
}

/** What a spend and save deal would save at 1x, 2x and 5x its minimum, beside the best other live deal. */
export async function previewSpendDeal(
  data: SpendDealInput,
): Promise<ApiResponse<{ preview: SpendDealPreview }>> {
  return call("/admin/spend-deals/preview", "POST", data);
}

// ─── Kits (FE 5) ─────────────────────────────────────────────────────────

export async function getAdminKits(): Promise<ApiResponse<{ kits: AdminKit[] }>> {
  return call("/admin/kits");
}

export async function createKit(data: KitInput): Promise<ApiResponse<{ kit: AdminKit }>> {
  return call("/admin/kits", "POST", data);
}

export async function updateKit(
  kitId: string,
  data: Partial<KitInput>,
): Promise<ApiResponse<{ kit: AdminKit }>> {
  return call(`/admin/kits/${id(kitId)}`, "PUT", data);
}

export async function switchKit(
  kitId: string,
  isActive: boolean,
): Promise<ApiResponse<{ kit: AdminKit }>> {
  return call(`/admin/kits/${id(kitId)}/switch`, "PATCH", { isActive });
}

/** A kit is archived, never deleted (orders keep the name they were bought under). */
export async function archiveKit(kitId: string): Promise<ApiResponse<null>> {
  return call(`/admin/kits/${id(kitId)}`, "DELETE");
}

/** Copies a kit switched off and outside any campaign; parts and images are copied. */
export async function copyKit(
  kitId: string,
  data: { name: string; slug: string },
): Promise<ApiResponse<{ kit: AdminKit }>> {
  return call(`/admin/kits/${id(kitId)}/copy`, "POST", data);
}

/** The parts with today's prices and stock, the saving and every warning for a proposed kit. Saves nothing. */
export async function previewKit(data: KitInput): Promise<ApiResponse<{ preview: KitPreview }>> {
  return call("/admin/kits/preview", "POST", data);
}

/** Upload one kit picture; the API sends it to Cloudinary and hands back the address for the kit's image list. */
export async function uploadKitImage(
  formData: FormData,
): Promise<ApiResponse<{ url: string; width: number; height: number }>> {
  try {
    const token = (await authWithToken())?.accessToken;
    if (!token) {
      return {
        success: false,
        message: "Please sign in again.",
        error: { code: "UNAUTHORIZED" },
        data: undefined,
      };
    }
    const response = await backendFetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"}/admin/kits/image`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData },
    );
    const body = await response.json();
    if (!response.ok) {
      return {
        success: false,
        message: body.message || "The image could not be uploaded.",
        error: body.error,
        data: undefined,
      };
    }
    return { success: true, message: body.message || "Image uploaded", data: body.data };
  } catch (error: unknown) {
    const e = handleApiError(error);
    return { success: false, message: e.message, error: e.error, data: undefined };
  }
}
