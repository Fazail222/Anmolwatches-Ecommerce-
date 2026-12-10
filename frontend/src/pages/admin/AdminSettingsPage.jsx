import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";
import { PAYMENT_METHOD_LABELS } from "../../utils/format.js";

const ALL_PAYMENT_METHODS = ["cod", "bank_transfer", "jazzcash", "easypaisa"];

export const AdminSettingsPage = () => {
  const { refreshPublicData } = useSettings();
  const { success, error: toastError } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getAdminSettings()
      .then((res) => {
        const s = res.data;
        setForm({
          storeName: s.storeName || "",
          contactPhone: s.contactPhone || "",
          whatsappNumber: s.whatsappNumber || "",
          contactEmail: s.contactEmail || "",
          shippingFee: String(s.shippingFee ?? 0),
          freeShippingThreshold:
            s.freeShippingThreshold != null ? String(s.freeShippingThreshold) : "",
          lowStockThreshold: String(s.lowStockThreshold ?? 5),
          paymentMethodsEnabled: s.paymentMethodsEnabled || ["cod"],
          manualPaymentInstructions: s.manualPaymentInstructions || "",
          returnPolicySummary: s.returnPolicySummary || "",
          shippingPolicySummary: s.shippingPolicySummary || "",
          warrantySummary: s.warrantySummary || "",
        });
      })
      .catch((err) => toastError(err.message || "Failed to load settings"));
  }, [toastError]);

  const toggleMethod = (method) => {
    setForm((prev) => {
      const exists = prev.paymentMethodsEnabled.includes(method);
      const next = exists
        ? prev.paymentMethodsEnabled.filter((m) => m !== method)
        : [...prev.paymentMethodsEnabled, method];
      return { ...prev, paymentMethodsEnabled: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.paymentMethodsEnabled.length === 0) {
      toastError("Enable at least one payment method");
      return;
    }
    setSaving(true);
    try {
      await api.updateAdminSettings({
        storeName: form.storeName,
        contactPhone: form.contactPhone,
        whatsappNumber: form.whatsappNumber,
        contactEmail: form.contactEmail,
        shippingFee: Number(form.shippingFee),
        freeShippingThreshold:
          form.freeShippingThreshold !== "" ? Number(form.freeShippingThreshold) : null,
        lowStockThreshold: Number(form.lowStockThreshold),
        paymentMethodsEnabled: form.paymentMethodsEnabled,
        manualPaymentInstructions: form.manualPaymentInstructions,
        returnPolicySummary: form.returnPolicySummary,
        shippingPolicySummary: form.shippingPolicySummary,
        warrantySummary: form.warrantySummary,
      });
      await refreshPublicData();
      success("Store settings updated");
    } catch (err) {
      toastError(err.message || "Failed to update settings");
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <div className="skeleton-shimmer h-96 rounded-2xl" />;
  }

  return (
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Configuration</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ivory">Store Settings</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="glass-panel rounded-2xl p-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Store Name" required>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Contact Email" required>
            <input
              type="email"
              required
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Contact Phone">
            <input
              type="tel"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="WhatsApp Number">
            <input
              type="tel"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Flat Shipping Fee (PKR)" required>
            <input
              type="number"
              min="0"
              required
              value={form.shippingFee}
              onChange={(e) => setForm({ ...form, shippingFee: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Free Shipping Threshold (blank = off)">
            <input
              type="number"
              min="0"
              value={form.freeShippingThreshold}
              onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Default Low-Stock Threshold">
            <input
              type="number"
              min="0"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              className={inputClass}
            />
          </FormField>
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-ivory">Payment Methods</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ALL_PAYMENT_METHODS.map((m) => (
              <label
                key={m}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-slatecard px-4 py-3 text-sm text-ivory"
              >
                <input
                  type="checkbox"
                  checked={form.paymentMethodsEnabled.includes(m)}
                  onChange={() => toggleMethod(m)}
                  className="accent-gold"
                />
                {PAYMENT_METHOD_LABELS[m] || m}
              </label>
            ))}
          </div>

          <FormField label="Manual Payment Instructions">
            <textarea
              rows={3}
              value={form.manualPaymentInstructions}
              onChange={(e) => setForm({ ...form, manualPaymentInstructions: e.target.value })}
              placeholder="Bank IBAN, JazzCash / Easypaisa account title & WhatsApp receipt instructions..."
              className={inputClass}
            />
          </FormField>
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-ivory">Policy Summaries</h2>
          <FormField label="Shipping Policy Summary">
            <input
              type="text"
              value={form.shippingPolicySummary}
              onChange={(e) => setForm({ ...form, shippingPolicySummary: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Return Policy Summary">
            <input
              type="text"
              value={form.returnPolicySummary}
              onChange={(e) => setForm({ ...form, returnPolicySummary: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Warranty Summary">
            <input
              type="text"
              value={form.warrantySummary}
              onChange={(e) => setForm({ ...form, warrantySummary: e.target.value })}
              className={inputClass}
            />
          </FormField>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-gold-light px-6 py-3 text-sm font-bold text-obsidian hover:brightness-105 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Store Settings"}
          </button>
        </div>
      </form>
    </PageTransition>
  );
};
