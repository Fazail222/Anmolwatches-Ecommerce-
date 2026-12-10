import { MapPin, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { FormField, inputClass } from "../../components/ui/FormField.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useToast } from "../../hooks/useToast.js";
import { api } from "../../services/api.js";

const EMPTY_ADDRESS = {
  label: "Home",
  fullName: "",
  phone: "",
  city: "",
  address: "",
  landmark: "",
  isDefault: false,
};

export const AccountProfilePage = () => {
  const { customer, setCustomer } = useAuth();
  const { success, error: toastError } = useToast();

  const [profile, setProfile] = useState({
    name: customer?.name || "",
    phone: customer?.phone || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDRESS);
  const [showAddForm, setShowAddForm] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    api
      .getAddresses()
      .then((res) => setAddresses(res.data || []))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile(profile);
      setCustomer(res.data.customer);
      success("Profile updated");
    } catch (err) {
      toastError(err.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      const res = await api.addAddress(addrForm);
      setAddresses(res.data || []);
      setAddrForm(EMPTY_ADDRESS);
      setShowAddForm(false);
      success("Address added");
    } catch (err) {
      toastError(err.message || "Failed to add address");
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      const res = await api.updateAddress(addressId, { isDefault: true });
      setAddresses(res.data || []);
      success("Default address updated");
    } catch (err) {
      toastError(err.message || "Failed to update default address");
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      const res = await api.deleteAddress(addressId);
      setAddresses(res.data || []);
      success("Address removed");
    } catch (err) {
      toastError(err.message || "Failed to remove address");
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="glass-panel rounded-2xl p-6">
        <h1 className="font-serif text-2xl font-semibold text-ivory">Profile Details</h1>
        <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Full Name" required>
            <input
              type="text"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Phone Number" hint="Pakistan format e.g. 03001234567">
            <input
              type="tel"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-obsidian hover:bg-gold-light disabled:opacity-50"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-gold" />
            <h2 className="font-serif text-2xl font-semibold text-ivory">Saved Addresses</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 bg-gold/10 px-3.5 py-2 text-xs font-semibold text-gold-light hover:bg-gold hover:text-obsidian"
          >
            <Plus className="h-3.5 w-3.5" />
            {showAddForm ? "Cancel" : "Add Address"}
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddAddress}
            className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-obsidian/60 p-5 sm:grid-cols-2"
          >
            <FormField label="Label">
              <input
                type="text"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                placeholder="Home / Office"
                className={inputClass}
              />
            </FormField>
            <FormField label="Recipient Name" required>
              <input
                type="text"
                required
                value={addrForm.fullName}
                onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <FormField label="Phone" required>
              <input
                type="tel"
                required
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                placeholder="03001234567"
                className={inputClass}
              />
            </FormField>
            <FormField label="City" required>
              <input
                type="text"
                required
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Street Address" required>
                <input
                  type="text"
                  required
                  value={addrForm.address}
                  onChange={(e) => setAddrForm({ ...addrForm, address: e.target.value })}
                  className={inputClass}
                />
              </FormField>
            </div>
            <FormField label="Landmark (Optional)">
              <input
                type="text"
                value={addrForm.landmark}
                onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                className={inputClass}
              />
            </FormField>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-mist">
              <input
                type="checkbox"
                checked={addrForm.isDefault}
                onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                className="accent-gold"
              />
              Set as default address
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={savingAddr}
                className="rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-obsidian hover:bg-gold-light"
              >
                {savingAddr ? "Saving..." : "Save Address"}
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {addresses.length === 0 ? (
            <p className="text-sm text-mist sm:col-span-2">No saved addresses yet.</p>
          ) : (
            addresses.map((addr) => (
              <div
                key={addr._id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-slatecard/80 p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wider text-gold uppercase">
                      {addr.label || "Address"}
                    </span>
                    {addr.isDefault && (
                      <span className="rounded-full bg-emerald-dial/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-glow">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ivory">{addr.fullName}</p>
                  <p className="font-mono text-xs text-mist">{addr.phone}</p>
                  <p className="mt-1 text-xs text-mist">
                    {addr.address}, {addr.city}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr._id)}
                      className="text-xs font-medium text-gold-light hover:underline"
                    >
                      Make Default
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr._id)}
                    className="inline-flex items-center gap-1 text-xs text-crimson hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </PageTransition>
  );
};
