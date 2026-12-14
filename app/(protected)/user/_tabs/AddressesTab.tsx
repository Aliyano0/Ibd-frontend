"use client";

/**
 * Addresses tab (Spec 040 §5) — the customer's saved address book.
 *
 * Backed by the /users/addresses* endpoints; the default address is what checkout
 * preselects. CRUD is inline: the add/edit form replaces the list while open.
 */

import { AdminCardListSkeleton } from "@/components/ui/skeleton";
import { useCallback, useEffect, useState } from "react";
import type { Address } from "@/types/api";
import { getUserAddresses, addAddress, updateAddress, deleteAddress } from "@/app/actions/user";
import { toast } from "sonner";
import RegionSelect from "@/components/address/RegionSelect";
import { readableProvince, resolveRegion } from "@/lib/deliveryRegions";

interface AddressFormState {
  fullName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

const EMPTY_ADDRESS: AddressFormState = {
  fullName: "",
  phoneNumber: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "Pakistan",
  isDefault: false,
};

const labelCls = "block font-body font-bold text-xs uppercase tracking-widest text-gray-500 mb-1.5";
const inputCls =
  "w-full px-3 py-2.5 border border-gray-200 rounded-xl font-body text-sm text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy transition-all bg-white";

export default function AddressesTab() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormState>(EMPTY_ADDRESS);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Karachi has its own delivery price, so its name must stay readable (spec 060)
  const inKarachi = resolveRegion(form.state, form.city) === "KARACHI";

  const fetchAddresses = useCallback(async () => {
    try {
      const response = await getUserAddresses();
      if (response.success && response.data) {
        setAddresses(response.data);
      } else {
        setError(response.message || "Could not load your addresses");
      }
    } catch {
      setError("Could not load your addresses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads on mount; the loading flag belongs to that request
    void fetchAddresses();
  }, [fetchAddresses]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_ADDRESS);
    setFormOpen(true);
    setError("");
  };

  const openEdit = (address: Address) => {
    setEditingId(address.id);
    setForm({
      fullName: address.fullName,
      phoneNumber: address.phoneNumber,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2 ?? "",
      city: address.city,
      state: readableProvince(address.state),
      postalCode: address.postalCode,
      country: address.country,
      isDefault: false,
    });
    setFormOpen(true);
    setError("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");

    try {
      const payload = {
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim() || undefined,
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        country: form.country.trim(),
        isDefault: form.isDefault,
      };

      const response = editingId
        ? await updateAddress(editingId, payload)
        : await addAddress(payload);

      if (response.success) {
        toast.success(editingId ? "Address updated" : "Address saved");
        setFormOpen(false);
        setEditingId(null);
        await fetchAddresses();
      } else {
        setError(response.message || "Could not save the address");
      }
    } catch {
      setError("Could not save the address");
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    const response = await updateAddress(addressId, { isDefault: true }).catch(() => null);
    if (response?.success) {
      toast.success("Default address updated");
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === addressId })));
    } else {
      toast.error(response?.message || "Could not set the default address");
    }
  };

  const handleDelete = async (addressId: string) => {
    setDeletingId(addressId);
    try {
      const response = await deleteAddress(addressId);
      if (response.success) {
        toast.success("Address deleted");
        setAddresses((prev) => prev.filter((a) => a.id !== addressId));
      } else {
        toast.error(response.message || "Could not delete the address");
      }
    } catch {
      toast.error("Could not delete the address");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add / edit form */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4"
        >
          <h3 className="font-heading text-base text-ibd-dark">
            {editingId ? "Edit Address" : "Add Address"}
          </h3>

          {error && (
            <p className="font-body text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="addressestab-full-name" className={labelCls}>
                Full Name
              </label>
              <input
                id="addressestab-full-name"
                className={inputCls}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
                minLength={2}
              />
            </div>
            <div>
              <label htmlFor="addressestab-phone-number" className={labelCls}>
                Phone Number
              </label>
              <input
                id="addressestab-phone-number"
                className={inputCls}
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                required
                placeholder="+92300…"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="addressestab-address-line-1" className={labelCls}>
                Address Line 1
              </label>
              <input
                id="addressestab-address-line-1"
                className={inputCls}
                value={form.addressLine1}
                onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                required
                minLength={5}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="addressestab-address-line-2-optional" className={labelCls}>
                Address Line 2 (optional)
              </label>
              <input
                id="addressestab-address-line-2-optional"
                className={inputCls}
                value={form.addressLine2}
                onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="addressestab-city" className={labelCls}>
                City
              </label>
              <input
                id="addressestab-city"
                className={`${inputCls} read-only:bg-gray-50 read-only:text-gray-600`}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                readOnly={inKarachi}
                required
              />
              {inKarachi && (
                <p className="font-body text-xs text-gray-500 mt-1.5">
                  Add your area to address line 1.
                </p>
              )}
            </div>
            <div>
              <label htmlFor="addressestab-state-province" className={labelCls}>
                Province / Region
              </label>
              <RegionSelect
                id="addressestab-state-province"
                className={inputCls}
                province={form.state}
                city={form.city}
                onChange={({ province, city }) => setForm({ ...form, state: province, city })}
                required
              />
            </div>
            <div>
              <label htmlFor="addressestab-postal-code" className={labelCls}>
                Postal Code
              </label>
              <input
                id="addressestab-postal-code"
                className={inputCls}
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                required
                minLength={3}
              />
            </div>
            <div>
              <label htmlFor="addressestab-country" className={labelCls}>
                Country
              </label>
              <input
                id="addressestab-country"
                className={inputCls}
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-2 font-body text-sm text-gray-600">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-ibd-navy focus:ring-ibd-navy/30"
            />
            Set as my default address
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 bg-ibd-navy text-white font-body font-bold text-sm rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Address"}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
                setError("");
              }}
              disabled={saving}
              className="flex-1 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-body font-bold text-sm rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!formOpen && (
        <button
          onClick={openAdd}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-2xl font-body font-bold text-sm text-gray-500 hover:text-ibd-navy hover:border-ibd-navy/40 transition-colors"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add New Address
        </button>
      )}

      {/* Address cards */}
      {loading ? (
        <AdminCardListSkeleton label="Loading your addresses" rows={2} />
      ) : addresses.length === 0 && !formOpen ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
          <h3 className="font-heading text-xl text-ibd-dark mb-2">No saved addresses</h3>
          <p className="font-body text-sm text-gray-500">
            Save an address to check out faster next time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((address) => (
            <div
              key={address.id}
              className={`bg-white rounded-2xl border shadow-sm p-5 ${
                address.isDefault ? "border-ibd-navy/40" : "border-gray-100"
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="font-body font-bold text-sm text-ibd-dark truncate">
                    {address.fullName}
                  </p>
                  {address.isDefault && (
                    <span className="font-body text-[10px] font-bold uppercase tracking-widest text-ibd-navy bg-ibd-navy/10 px-2 py-0.5 rounded-full shrink-0">
                      Default
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(address)}
                    aria-label="Edit address"
                    className="p-1.5 text-gray-400 hover:text-ibd-navy rounded-lg transition-colors"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(address.id)}
                    disabled={deletingId === address.id}
                    aria-label="Delete address"
                    className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="space-y-0.5 font-body text-sm text-gray-600">
                <p>{address.addressLine1}</p>
                {address.addressLine2 && <p>{address.addressLine2}</p>}
                <p>
                  {address.city}, {address.state} {address.postalCode}
                </p>
                <p>{address.country}</p>
                <p className="pt-1 text-gray-500">{address.phoneNumber}</p>
              </div>

              {!address.isDefault && (
                <button
                  onClick={() => handleSetDefault(address.id)}
                  className="mt-3 font-body font-bold text-xs text-ibd-navy hover:text-ibd-dark transition-colors"
                >
                  Set as default
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
