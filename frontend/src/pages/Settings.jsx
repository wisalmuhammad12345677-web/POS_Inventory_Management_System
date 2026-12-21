
import { useEffect, useState } from "react";
import { Store, User, Bell, Shield, Save } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState({
    storeName: "",
    ownerName: "",
    email: "",
    phone: "",
    address: "",
    logoUrl: "",
    currency: "PKR",
    taxRate: "0",
    lowStock: "10",
  });

  const [notifications, setNotifications] = useState({
    lowStock: true,
    sales: true,
    purchases: false,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await api.get("/settings/index.php");

      if (response.data.success) {
        const data = response.data.data;

        setSettings({
          storeName: data.store_name || "",
          ownerName: data.owner_name || "",
          email: data.email || "",
          phone: data.phone || "",
          address: data.address || "",
          logoUrl: data.logo_url || "",
          currency: data.currency || "PKR",
          taxRate: data.tax_rate ?? "0",
          lowStock: data.low_stock ?? "10",
        });

        setNotifications(data.notifications || {
          lowStock: true,
          sales: true,
          purchases: false,
        });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not load settings."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setSettings((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleNotificationChange = (key, checked) => {
    setNotifications((prev) => ({
      ...prev,
      [key]: checked,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await api.put("/settings/index.php", {
        ...settings,
        notifications,
      });

      if (response.data.success) {
        toast.success("Settings saved successfully!");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to save settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-500";

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your store and system preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex items-center gap-3 border-b pb-4">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-600">
              <Store size={22} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">
                Store Information
              </h2>
              <p className="text-sm text-slate-500">
                Basic information about your business.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Store Name
              </label>
              <input
                required
                name="storeName"
                value={settings.storeName}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Owner Name
              </label>
              <input
                required
                name="ownerName"
                value={settings.ownerName}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                required
                type="email"
                name="email"
                value={settings.email}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Phone Number
              </label>
              <input
                name="phone"
                value={settings.phone}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Store Address
              </label>
              <textarea
                name="address"
                rows="3"
                value={settings.address}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Store Logo URL (optional)
              </label>
              <input
                type="url"
                name="logoUrl"
                value={settings.logoUrl}
                onChange={handleChange}
                placeholder="https://example.com/store-logo.png"
                className={inputClass}
              />
              <p className="mt-1 text-xs text-slate-500">Used on printed receipts. Leave blank to show a store name monogram.</p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex items-center gap-3 border-b pb-4">
            <div className="rounded-lg bg-purple-100 p-3 text-purple-600">
              <User size={22} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">
                System Preferences
              </h2>
              <p className="text-sm text-slate-500">
                Configure currency and inventory settings.
              </p>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Currency
              </label>
              <select
                name="currency"
                value={settings.currency}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="PKR">PKR - Pakistani Rupee</option>
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Tax Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                name="taxRate"
                value={settings.taxRate}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Low Stock Alert Quantity
              </label>
              <input
                type="number"
                min="0"
                step="1"
                name="lowStock"
                value={settings.lowStock}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex items-center gap-3 border-b pb-4">
            <div className="rounded-lg bg-orange-100 p-3 text-orange-600">
              <Bell size={22} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">
                Notification Preferences
              </h2>
              <p className="text-sm text-slate-500">
                Choose which notifications you want to receive.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {[
              {
                key: "lowStock",
                title: "Low Stock Alerts",
                description: "Get notified when products are running low.",
              },
              {
                key: "sales",
                title: "Sales Notifications",
                description: "Receive notifications for completed sales.",
              },
              {
                key: "purchases",
                title: "Purchase Notifications",
                description: "Receive notifications for new purchases.",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-sm font-medium text-slate-800">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {item.description}
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={notifications[item.key]}
                  onChange={(e) =>
                    handleNotificationChange(item.key, e.target.checked)
                  }
                  className="h-5 w-5 cursor-pointer accent-blue-600"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-3 text-green-600">
              <Shield size={22} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">Security</h2>
              <p className="text-sm text-slate-500">
                Security and account management features will be connected
                separately.
              </p>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={18} />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Settings;
