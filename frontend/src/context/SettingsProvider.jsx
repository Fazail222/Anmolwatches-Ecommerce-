import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../services/api.js";
import { SettingsContext } from "./contexts.js";

const DEFAULT_SETTINGS = {
  storeName: "Anmol Watches",
  contactPhone: "+923058228633",
  whatsappNumber: "+923058228633",
  contactEmail: "support@anmolwatches.pk",
  shippingFee: 250,
  freeShippingThreshold: null,
  paymentMethodsEnabled: ["cod"],
  manualPaymentInstructions: "",
  returnPolicySummary: "7-day easy return or exchange on unworn watches in original packaging.",
  shippingPolicySummary: "Nationwide delivery across Pakistan within 2-5 business days.",
  warrantySummary: "1-year movement warranty on eligible timepieces.",
  currency: "PKR",
};

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshPublicData = useCallback(async () => {
    try {
      const [settingsRes, catRes] = await Promise.all([
        api.getPublicSettings(),
        api.getPublicCategories(),
      ]);
      if (settingsRes?.data) {
        setSettings((prev) => ({ ...prev, ...settingsRes.data }));
      }
      if (Array.isArray(catRes?.data)) {
        setCategories(catRes.data);
      }
    } catch {
      // Keep graceful defaults if API is temporarily unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.getPublicSettings(), api.getPublicCategories()])
      .then(([settingsRes, catRes]) => {
        if (!active) return;
        if (settingsRes?.data) {
          setSettings((prev) => ({ ...prev, ...settingsRes.data }));
        }
        if (Array.isArray(catRes?.data)) {
          setCategories(catRes.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      settings,
      categories,
      loading,
      refreshPublicData,
    }),
    [settings, categories, loading, refreshPublicData]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};
