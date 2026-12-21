
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Store, User, Mail, Lock, Phone, MapPin, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

function Register() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);

  const [form, setForm] = useState({
    storeName: "",
    ownerName: "",
    storeEmail: "",
    phone: "",
    address: "",
    currency: "PKR",
    adminName: "",
    adminEmail: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // React state updates on the next render; the ref also blocks rapid double clicks.
    if (submitting.current) return;

    if (form.password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const response = await api.post("/auth/register.php", {
        storeName: form.storeName,
        ownerName: form.ownerName,
        storeEmail: form.storeEmail,
        phone: form.phone,
        address: form.address,
        currency: form.currency,
        adminName: form.adminName,
        adminEmail: form.adminEmail,
        password: form.password,
      });

      if (response.data.success) {
        toast.success("Store registered successfully!");

        navigate("/login", { replace: true });
      } else {
        toast.error(response.data.message || "Registration could not be completed.", { id: "registration-error" });
      }
    } catch (error) {
      const responseData = error.response?.data;
      const responseMessage = typeof responseData === "string"
        ? responseData.trim()
        : responseData?.message;
      const message = responseMessage || (error.response
        ? `Registration failed (HTTP ${error.response.status}). The server did not provide an error message.`
        : `Cannot reach the registration API: ${error.message || "Check that the PHP server is running and the Vite /api proxy points to it."}`);
      toast.error(message, { id: "registration-error" });
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <div className="auth-screen min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-8">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600">
            <Store size={32} className="text-white" />
          </div>

          <h1 className="text-2xl font-bold text-slate-800">
            Create Your Store
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Register your business and create your Admin account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">

          {/* Store Information */}
          <section>
            <h2 className="mb-4 border-b pb-3 text-lg font-bold text-slate-800">
              Store Information
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>Store Name *</label>
                <input
                  required
                  name="storeName"
                  value={form.storeName}
                  onChange={handleChange}
                  placeholder="Enter store name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Owner Name *</label>
                <input
                  required
                  name="ownerName"
                  value={form.ownerName}
                  onChange={handleChange}
                  placeholder="Enter owner name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Store Email *</label>
                <input
                  required
                  type="email"
                  name="storeEmail"
                  value={form.storeEmail}
                  onChange={handleChange}
                  placeholder="store@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="03XXXXXXXXX"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Store Address</label>
                <textarea
                  rows="3"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter complete store address"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Currency</label>
                <select
                  name="currency"
                  value={form.currency}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="PKR">PKR - Pakistani Rupee</option>
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - British Pound</option>
                </select>
              </div>

            </div>
          </section>

          {/* Admin Information */}
          <section>
            <h2 className="mb-4 border-b pb-3 text-lg font-bold text-slate-800">
              Admin Account Information
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>Admin Name *</label>
                <div className="relative">
                  <User
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    required
                    name="adminName"
                    value={form.adminName}
                    onChange={handleChange}
                    placeholder="Enter admin name"
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Admin Email *</label>
                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    required
                    type="email"
                    name="adminEmail"
                    value={form.adminEmail}
                    onChange={handleChange}
                    placeholder="admin@example.com"
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Password *</label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    required
                    type="password"
                    minLength="8"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Minimum 8 characters"
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Confirm Password *</label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    required
                    type="password"
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    className={`${inputClass} pl-11`}
                  />
                </div>
              </div>

            </div>
          </section>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={19} className="animate-spin" />
                Creating Store...
              </>
            ) : (
              "Create Store Account"
            )}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-blue-600 hover:underline"
          >
            Login Here
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Register;
