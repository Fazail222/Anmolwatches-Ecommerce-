import { StoreSettings } from "../models/StoreSettings.js";

export const getOrCreateSettings = async (session = null) => {
  const options = session ? { session } : {};
  let settings = await StoreSettings.findOne({ singletonKey: "default" }, null, options);
  if (!settings) {
    settings = await StoreSettings.findOneAndUpdate(
      { singletonKey: "default" },
      { $setOnInsert: { singletonKey: "default" } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, ...options }
    );
  }
  return settings;
};

export const getPublicSettings = async () => {
  const settings = await getOrCreateSettings();
  return {
    storeName: settings.storeName,
    contactPhone: settings.contactPhone,
    whatsappNumber: settings.whatsappNumber,
    contactEmail: settings.contactEmail,
    shippingFee: settings.shippingFee,
    freeShippingThreshold: settings.freeShippingThreshold,
    paymentMethodsEnabled: settings.paymentMethodsEnabled,
    manualPaymentInstructions: settings.manualPaymentInstructions,
    returnPolicySummary: settings.returnPolicySummary,
    shippingPolicySummary: settings.shippingPolicySummary,
    warrantySummary: settings.warrantySummary,
    currency: settings.currency,
  };
};

export const updateSettings = async (payload) => {
  await getOrCreateSettings();
  const updated = await StoreSettings.findOneAndUpdate(
    { singletonKey: "default" },
    { $set: payload },
    { returnDocument: "after", runValidators: true }
  );
  return updated;
};
