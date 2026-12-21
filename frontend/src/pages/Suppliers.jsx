
import { useEffect, useState } from "react";
import api from "../services/api";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Truck,
  X,
  Mail,
  Phone,
  MapPin,
  Users,
  CheckCircle2,
  Building2,
  ArrowUpRight,
  Package,
} from "lucide-react";

import toast, { Toaster } from "react-hot-toast";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch suppliers from MySQL
  const fetchSuppliers = async () => {
    try {
      setLoading(true);

      const response = await api.get("/suppliers/index.php");

      if (response.data.success) {
        setSuppliers(
          response.data.suppliers.map((supplier) => ({
            ...supplier,
            id: Number(supplier.id),
            name: supplier.name || "",
            email: supplier.email || "",
            phone: supplier.phone || "",
            address: supplier.address || "",
          }))
        );
      }
    } catch (error) {
      console.error("Fetch Suppliers Error:", error);
      toast.error(
        error.response?.data?.message || "Failed to load suppliers"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  // Search suppliers
  const filtered = suppliers.filter((supplier) => {
    const searchText = search.trim().toLowerCase();

    const supplierText = [
      supplier.name,
      supplier.email,
      supplier.phone,
      supplier.address,
    ]
      .map((value) => String(value || "").toLowerCase())
      .join(" ");

    return supplierText.includes(searchText);
  });

  // Open Add Modal
  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowModal(true);
  };

  // Open Edit Modal
  const openEdit = (supplier) => {
    setEditingId(supplier.id);

    setForm({
      name: supplier.name,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
    });

    setShowModal(true);
  };

  // Close Modal
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  // Add or Update Supplier
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Supplier name and phone are required");
      return;
    }

    const data = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    try {
      setSaving(true);

      let response;

      if (editingId !== null) {
        response = await api.put("/suppliers/index.php", {
          id: editingId,
          ...data,
        });
      } else {
        response = await api.post("/suppliers/index.php", data);
      }

      if (response.data.success) {
        toast.success(
          editingId !== null
            ? "Supplier updated successfully"
            : "Supplier added successfully"
        );

        setShowModal(false);
        setEditingId(null);
        setForm({ ...emptyForm });

        await fetchSuppliers();
      }
    } catch (error) {
      console.error("Save Supplier Error:", error);

      toast.error(
        error.response?.data?.message || "Failed to save supplier"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete Supplier
  const deleteSupplier = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this supplier?"
      )
    ) {
      return;
    }

    try {
      const response = await api.delete("/suppliers/index.php", {
        data: { id },
      });

      if (response.data.success) {
        toast.success("Supplier deleted successfully");
        await fetchSuppliers();
      }
    } catch (error) {
      console.error("Delete Supplier Error:", error);

      toast.error(
        error.response?.data?.message || "Failed to delete supplier"
      );
    }
  };

  // Summary Cards
  const summaryCards = [
    {
      title: "Total Suppliers",
      value: suppliers.length,
      icon: Users,
      gradient: "from-blue-500 to-indigo-600",
      subtitle: "Registered suppliers",
    },
    {
      title: "Supplier Records",
      value: suppliers.length,
      icon: CheckCircle2,
      gradient: "from-emerald-500 to-green-600",
      subtitle: "Available contacts",
    },
    {
      title: "With Email",
      value: suppliers.filter((s) => s.email.trim()).length,
      icon: Mail,
      gradient: "from-purple-500 to-violet-600",
      subtitle: "Email contacts",
    },
    {
      title: "With Address",
      value: suppliers.filter((s) => s.address.trim()).length,
      icon: MapPin,
      gradient: "from-orange-400 to-amber-500",
      subtitle: "Saved locations",
    },
  ];

  return (
    <div className="space-y-7 animate-fade-in pb-10">
      <Toaster position="top-right" />

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold">
              <Truck size={13} />
              Supplier Management
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
            Suppliers
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Manage supplier information, contact details,
            and business relationships.
          </p>
        </div>

        <button
          onClick={openAdd}
          className="group inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-3 rounded-xl font-semibold text-sm shadow-lg shadow-blue-500/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
        >
          <Plus
            size={19}
            className="group-hover:rotate-90 transition-transform duration-300"
          />
          Add New Supplier
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="group relative bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden"
            >
              <div className="absolute -right-10 -top-10 w-28 h-28 rounded-full bg-slate-50 group-hover:scale-150 transition-transform duration-500" />

              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>

                  <h2 className="text-3xl font-extrabold text-slate-800 mt-3">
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

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="relative w-full md:max-w-md">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone or address..."
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Package size={17} className="text-blue-500" />
            Showing
            <span className="font-bold text-slate-800">
              {filtered.length}
            </span>
            of {suppliers.length} suppliers
          </div>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              All Suppliers
            </h2>

            <p className="text-xs text-slate-400 mt-1">
              Supplier directory and contact information
            </p>
          </div>

          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Building2 size={20} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 uppercase text-[11px] tracking-wider">
                <th className="px-6 py-4 font-bold">Supplier</th>
                <th className="px-6 py-4 font-bold">Email</th>
                <th className="px-6 py-4 font-bold">Phone</th>
                <th className="px-6 py-4 font-bold">Address</th>
                <th className="px-6 py-4 font-bold text-center">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center text-slate-500">
                    Loading suppliers...
                  </td>
                </tr>
              ) : (
                <>
                  {filtered.map((supplier) => (
                    <tr
                      key={supplier.id}
                      className="group hover:bg-blue-50/30 transition-colors duration-200"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                            <Truck size={20} />
                          </div>

                          <div>
                            <p className="font-bold text-slate-800">
                              {supplier.name}
                            </p>

                            <p className="text-xs text-slate-400 mt-1">
                              Supplier #{supplier.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {supplier.email ? (
                          <a
                            href={`mailto:${supplier.email}`}
                            className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
                          >
                            <Mail size={15} className="text-slate-400" />
                            {supplier.email}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <a
                          href={`tel:${supplier.phone}`}
                          className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
                        >
                          <Phone size={15} className="text-slate-400" />
                          {supplier.phone || "—"}
                        </a>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-slate-600">
                          <MapPin
                            size={15}
                            className="text-slate-400 shrink-0"
                          />
                          {supplier.address || "—"}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(supplier)}
                            title="Edit supplier"
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all duration-200"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteSupplier(supplier.id)}
                            title="Delete supplier"
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-200"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                          <Truck size={30} className="text-slate-400" />
                        </div>

                        <h3 className="text-base font-bold text-slate-700">
                          No suppliers found
                        </h3>

                        <p className="text-sm text-slate-400 mt-2">
                          Try another search or add a new supplier.
                        </p>

                        <button
                          type="button"
                          onClick={openAdd}
                          className="inline-flex items-center gap-2 mt-5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                        >
                          <Plus size={16} />
                          Add Supplier
                        </button>
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length > 0 && (
          <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Showing {filtered.length} supplier records
            </p>

            <div className="flex items-center gap-1 text-xs font-semibold text-blue-600">
              Supplier Directory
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
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Truck size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    {editingId !== null
                      ? "Edit Supplier"
                      : "Add New Supplier"}
                  </h2>

                  <p className="text-xs text-slate-400 mt-1">
                    {editingId !== null
                      ? "Update supplier information"
                      : "Enter supplier contact details"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {[
                {
                  label: "Supplier Name",
                  key: "name",
                  required: true,
                  placeholder: "Enter supplier name",
                  icon: Building2,
                },
                {
                  label: "Email Address",
                  key: "email",
                  type: "email",
                  placeholder: "supplier@example.com",
                  icon: Mail,
                },
                {
                  label: "Phone Number",
                  key: "phone",
                  type: "tel",
                  required: true,
                  placeholder: "03XXXXXXXXX",
                  icon: Phone,
                },
                {
                  label: "Address",
                  key: "address",
                  placeholder: "City, Country",
                  icon: MapPin,
                },
              ].map((field) => {
                const Icon = field.icon;

                return (
                  <div key={field.key}>
                    <label
                      htmlFor={`supplier-${field.key}`}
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
                        id={`supplier-${field.key}`}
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
                        className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                      />
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="px-5 py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/20 transition-all disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Update Supplier"
                    : "Save Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Suppliers;
