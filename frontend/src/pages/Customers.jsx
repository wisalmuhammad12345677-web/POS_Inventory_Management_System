
import { useEffect, useState } from "react";
import api from "../services/api";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  X,
  Mail,
  Phone,
  MapPin,
  Wallet,
  UserRound,
  ShoppingBag,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";

import toast, { Toaster } from "react-hot-toast";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Fetch customers from database
  const fetchCustomers = async () => {
    try {
      setLoading(true);

      const response = await api.get("/customers/index.php");

      if (response.data.success) {
        setCustomers(
          response.data.customers.map((customer) => ({
            ...customer,
            id: Number(customer.id),
            purchases: Number(customer.purchases || 0),
          }))
        );
      }
    } catch (error) {
      console.error("Fetch Customers Error:", error);

      toast.error(
        error.response?.data?.message ||
          "Failed to load customers"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Search customers
  const filteredCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.email || ""} ${customer.phone || ""} ${customer.address || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Summary calculations
  const totalPurchases = customers.reduce(
    (sum, customer) =>
      sum + Number(customer.purchases || 0),
    0
  );

  const averagePurchase =
    customers.length > 0
      ? totalPurchases / customers.length
      : 0;

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
      maximumFractionDigits: 2,
    })}`;

  // Open Add Modal
  const openAddModal = () => {
    setEditId(null);
    setForm({ ...emptyForm });
    setShowModal(true);
  };

  // Open Edit Modal
  const openEditModal = (customer) => {
    setEditId(customer.id);

    setForm({
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
    });

    setShowModal(true);
  };

  // Close Modal
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditId(null);
    setForm({ ...emptyForm });
  };

  // Add or Update Customer
  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    if (!data.name || !data.phone) {
      toast.error("Name and phone are required");
      return;
    }

    if (
      data.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
    ) {
      toast.error("Please enter a valid email address");
      return;
    }

    try {
      setSaving(true);

      let response;

      if (editId !== null) {
        // Update customer
        response = await api.put("/customers/index.php", {
          id: editId,
          ...data,
        });
      } else {
        // Add customer
        response = await api.post(
          "/customers/index.php",
          data
        );
      }

      if (response.data.success) {
        toast.success(
          editId !== null
            ? "Customer updated successfully"
            : "Customer added successfully"
        );

        setShowModal(false);
        setEditId(null);
        setForm({ ...emptyForm });

        await fetchCustomers();
      }
    } catch (error) {
      console.error("Save Customer Error:", error);

      toast.error(
        error.response?.data?.message ||
          "Failed to save customer"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete Customer
  const deleteCustomer = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);

      const response = await api.delete(
        "/customers/index.php",
        {
          data: { id },
        }
      );

      if (response.data.success) {
        toast.success("Customer deleted successfully");
        await fetchCustomers();
      }
    } catch (error) {
      console.error("Delete Customer Error:", error);

      toast.error(
        error.response?.data?.message ||
          "Failed to delete customer"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Summary Cards
  const summaryCards = [
    {
      title: "Total Customers",
      value: customers.length,
      subtitle: "Registered customers",
      icon: Users,
      gradient: "from-blue-500 to-indigo-600",
    },
    {
      title: "Total Purchase Value",
      value: formatCurrency(totalPurchases),
      subtitle: "Combined customer purchases",
      icon: Wallet,
      gradient: "from-emerald-500 to-green-600",
    },
    {
      title: "Average Purchase",
      value: formatCurrency(averagePurchase),
      subtitle: "Average per customer",
      icon: TrendingUp,
      gradient: "from-purple-500 to-violet-600",
    },
  ];

  return (
    <div className="space-y-7 animate-fade-in pb-10">
      <Toaster position="top-right" />

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold mb-2">
            <Users size={14} />
            Customer Management
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
            Customers
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Manage customer profiles, contact information and purchase records.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="group inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
        >
          <Plus
            size={19}
            className="group-hover:rotate-90 transition-transform duration-300"
          />
          Add New Customer
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="group relative overflow-hidden bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className="absolute -right-9 -top-9 w-28 h-28 rounded-full bg-slate-50 group-hover:scale-150 transition-transform duration-500" />

              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>

                  <h2 className="text-2xl font-extrabold text-slate-800 mt-3 tracking-tight break-words">
                    {card.value}
                  </h2>

                  <p className="text-xs text-slate-400 mt-2">
                    {card.subtitle}
                  </p>
                </div>

                <div
                  className={`w-12 h-12 shrink-0 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shadow-lg group-hover:rotate-6 group-hover:scale-110 transition-all duration-300`}
                >
                  <Icon size={23} className="text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Customer Search */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="relative w-full md:max-w-md">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search name, email, phone or address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500">
            <UserRound size={17} className="text-blue-500" />
            Showing
            <span className="font-bold text-slate-800">
              {filteredCustomers.length}
            </span>
            of {customers.length} customers
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              All Customers
            </h2>

            <p className="text-xs text-slate-400 mt-1">
              Customer directory and purchase information
            </p>
          </div>

          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShoppingBag size={20} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 uppercase text-[11px] tracking-wider">
                <th className="px-6 py-4 font-bold">Customer</th>
                <th className="px-6 py-4 font-bold">Email</th>
                <th className="px-6 py-4 font-bold">Phone</th>
                <th className="px-6 py-4 font-bold">Address</th>
                <th className="px-6 py-4 font-bold">Purchases</th>
                <th className="px-6 py-4 font-bold text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-16 text-center text-slate-500"
                  >
                    Loading customers...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="group hover:bg-blue-50/30 transition-colors duration-200"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 flex items-center justify-center font-bold text-sm group-hover:scale-105 transition-transform">
                            {customer.name
                              .split(" ")
                              .map((part) => part[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>

                          <div>
                            <p className="font-bold text-slate-800">
                              {customer.name}
                            </p>

                            <p className="text-xs text-slate-400 mt-1">
                              Customer #{customer.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {customer.email ? (
                          <a
                            href={`mailto:${customer.email}`}
                            className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
                          >
                            <Mail size={15} className="text-slate-400" />
                            {customer.email}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        {customer.phone ? (
                          <a
                            href={`tel:${customer.phone}`}
                            className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
                          >
                            <Phone size={15} className="text-slate-400" />
                            {customer.phone}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-slate-600">
                          <MapPin
                            size={15}
                            className="text-slate-400 shrink-0"
                          />
                          {customer.address || "—"}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-800">
                          {formatCurrency(customer.purchases)}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-center items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(customer)}
                            title="Edit customer"
                            aria-label={`Edit ${customer.name}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all duration-200"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            disabled={deletingId === customer.id}
                            onClick={() => deleteCustomer(customer.id)}
                            title="Delete customer"
                            aria-label={`Delete ${customer.name}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-200 disabled:opacity-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                          <Users size={30} className="text-slate-400" />
                        </div>

                        <h3 className="text-base font-bold text-slate-700">
                          No customers found
                        </h3>

                        <p className="text-sm text-slate-400 mt-2">
                          Try another search or add a new customer.
                        </p>

                        <button
                          type="button"
                          onClick={openAddModal}
                          className="inline-flex items-center gap-2 mt-5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                        >
                          <Plus size={16} />
                          Add Customer
                        </button>
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredCustomers.length > 0 && (
          <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Showing {filteredCustomers.length} customer records
            </p>

            <div className="flex items-center gap-1 text-xs font-semibold text-blue-600">
              Customer Directory
              <ArrowUpRight size={14} />
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !saving
            ) {
              closeModal();
            }
          }}
        >
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    {editId !== null
                      ? "Edit Customer"
                      : "Add New Customer"}
                  </h2>

                  <p className="text-xs text-slate-400 mt-1">
                    {editId !== null
                      ? "Update customer information"
                      : "Enter customer contact details"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={closeModal}
                aria-label="Close modal"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {[
                {
                  key: "name",
                  label: "Full Name",
                  required: true,
                  placeholder: "Enter customer name",
                  icon: UserRound,
                },
                {
                  key: "email",
                  label: "Email Address",
                  type: "email",
                  placeholder: "customer@example.com",
                  icon: Mail,
                },
                {
                  key: "phone",
                  label: "Phone Number",
                  type: "tel",
                  required: true,
                  placeholder: "03XXXXXXXXX",
                  icon: Phone,
                },
                {
                  key: "address",
                  label: "Address",
                  placeholder: "City, Country",
                  icon: MapPin,
                },
              ].map((field) => {
                const Icon = field.icon;

                return (
                  <div key={field.key}>
                    <label
                      htmlFor={`customer-${field.key}`}
                      className="block text-sm font-semibold text-slate-700 mb-2"
                    >
                      {field.label}
                      {field.required && (
                        <span className="text-red-500 ml-1">*</span>
                      )}
                    </label>

                    <div className="relative">
                      <Icon
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        id={`customer-${field.key}`}
                        type={field.type || "text"}
                        required={field.required || false}
                        value={form[field.key]}
                        disabled={saving}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-60"
                      />
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                  className="px-5 py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/20 transition-all disabled:opacity-60"
                >
                  {saving ? (
                    "Saving..."
                  ) : editId !== null ? (
                    <>
                      <Pencil size={17} />
                      Update Customer
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Save Customer
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Customers;
