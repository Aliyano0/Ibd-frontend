import { NextResponse, type NextRequest } from 'next/server';
import { saveDraftOrder } from '@/app/actions/draftOrders';
import type { CreateDraftOrderData } from '@/types/api';

/**
 * POST /api/checkout/draft — sendBeacon target (Spec 039 — Feature 8).
 *
 * `navigator.sendBeacon` cannot carry custom headers, so the guest CSRF pair is
 * forwarded inside the payload (`_csrfToken` / `_csrfSignature`) and re-attached
 * as headers when the `saveDraftOrder` server action calls the backend (the
 * draft endpoint uses `optionalCsrfProtection`, which requires the token for
 * unauthenticated requests).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const payload = (await request.json()) as CreateDraftOrderData & {
      _csrfToken?: string | null;
      _csrfSignature?: string | null;
    };

    const { _csrfToken, _csrfSignature, ...body } = payload;
    const result = await saveDraftOrder(body, _csrfToken, _csrfSignature);

    return NextResponse.json(result, { status: result.success ? 201 : 400 });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid draft payload' },
      { status: 400 }
    );
  }
}
