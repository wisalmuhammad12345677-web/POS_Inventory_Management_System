
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ShoppingCart,
  Truck,
  Package,
  Wallet,
  Clock,
  CheckCircle2,
  CalendarDays,
  Hash,
  Boxes,
  ArrowUpRight,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import api from "../services/api";

const emptyForm = {
  supplier_id: "",
  product_id: "",
  quantity: "",
  cost: "",
  date: new Date().toISOString().split("T")[0],
  status: "Pending",
};

function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

  // Fetch all required data
  const fetchData = async () => {
    try {
      setLoading(true);

      const [purchaseResponse, supplierResponse, productResponse] =
        await Promise.all([
          api.get("/purchases/index.php"),
          api.get("/suppliers/index.php"),
          api.get("/products/index.php"),
        ]);

      if (!purchaseResponse.data.success) {
        throw new Error("Could not load purchases.");
      }

      if (!supplierResponse.data.success) {
        throw new Error("Could not load suppliers.");
      }

      if (!productResponse.data.success) {
        throw new Error("Could not load products.");
      }

      setPurchases(
        (purchaseResponse.data.purchases || []).map((item) => ({
          ...item,
          id: Number(item.id),
          supplier_id: Number(item.supplier_id),
          product_id: Number(item.product_id),
          quantity: Number(item.quantity),
          cost: Number(item.cost),
          total_amount: Number(item.total_amount),
        }))
      );

      setSuppliers(supplierResponse.data.suppliers || []);
      setProducts(productResponse.data.products || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to load purchase data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Summary calculations
  const totalValue = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.total_amount || 0),
    0
  );

  const receivedPurchases = purchases.filter(
    (purchase) => purchase.status === "Received"
  );

  const pendingPurchases = purchases.filter(
    (purchase) => purchase.status === "Pending"
  );

  const filteredPurchases = purchases.filter((purchase) => {
    const matchesSearch = `
      ${purchase.supplier || ""}
      ${purchase.product || ""}
      ${purchase.status || ""}
      ${purchase.id}
    `
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ||
      purchase.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const selectedProduct = products.find(
    (product) => Number(product.id) === Number(form.product_id)
  );

  const openAddModal = () => {
    setEditId(null);
    setForm({
      ...emptyForm,
      date: new Date().toISOString().split("T")[0],
    });
    setShowModal(true);
  };

  const openEditModal = (purchase) => {
    setEditId(purchase.id);

    setForm({
      supplier_id: String(purchase.supplier_id),
      product_id: String(purchase.product_id),
      quantity: String(purchase.quantity),
      cost: String(purchase.cost),
      date: purchase.date,
      status: purchase.status,
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditId(null);
    setForm({ ...emptyForm });
  };

  // Add or update purchase
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.supplier_id ||
      !form.product_id ||
      !form.quantity ||
      Number(form.quantity) <= 0 ||
      form.cost === "" ||
      Number(form.cost) < 0 ||
      !form.date
    ) {
      toast.error("Please enter valid purchase details.");
      return;
    }

    const purchaseData = {
      supplier_id: Number(form.supplier_id),
      product_id: Number(form.product_id),
      quantity: Number(form.quantity),
      unit_cost: Number(form.cost),
      purchase_date: form.date,
      status: form.status,
    };

    try {
      setSaving(true);

      if (editId !== null) {
        const response = await api.put("/purchases/index.php", {
          id: editId,
          ...purchaseData,
        });

        if (!response.data.success) {
          throw new Error(
            response.data.message || "Purchase update failed."
          );
        }

        toast.success("Purchase updated successfully.");
      } else {
        const response = await api.post(
          "/purchases/index.php",
          purchaseData
        );

        if (!response.data.success) {
          throw new Error(
            response.data.message || "Purchase creation failed."
          );
        }

        toast.success("Purchase added successfully.");
      }

      setShowModal(false);
      setEditId(null);
      setForm({ ...emptyForm });

      await fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Purchase operation failed."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete purchase
  const deletePurchase = async (id) => {
    if (
      !window.confirm("Are you sure you want to delete this purchase?")
    ) {
      return;
    }

    try {
      const response = await api.delete("/purchases/index.php", {
        data: { id },
      });

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Purchase deletion failed."
        );
      }

      toast.success("Purchase deleted successfully.");
      await fetchData();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Could not delete purchase."
      );
    }
  };

  const summaryCards = [
    {
      title: "Total Purchases",
      value: purchases.length,
      subtitle: "All purchase records",
      icon: ShoppingCart,
      gradient: "from-blue-500 to-indigo-600",
    },
    {
      title: "Total Purchase Value",
      value: formatCurrency(totalValue),
      subtitle: "Combined purchase amount",
      icon: Wallet,
      gradient: "from-emerald-500 to-green-600",
    },
    {
      title: "Received Orders",
      value: receivedPurchases.length,
      subtitle: "Successfully received",
      icon: CheckCircle2,
      gradient: "from-purple-500 to-violet-600",
    },
    {
      title: "Pending Orders",
      value: pendingPurchases.length,
      subtitle: "Awaiting delivery",
      icon: Clock,
      gradient: "from-orange-400 to-amber-500",
    },
  ];

  return (
    <div className="space-y-7 animate-fade-in pb-10">
      <Toaster position="top-right" />

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold mb-2">
            <ShoppingCart size={14} />
            Purchase Management
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
            Purchases
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Manage supplier purchases, incoming stock and order records.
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
          Add New Purchase
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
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

      {/* Search and Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="relative w-full lg:max-w-md">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search supplier, product or purchase ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {["All", "Received", "Pending"].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  statusFilter === status
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4 text-sm text-slate-500">
          <Package size={16} className="text-blue-500" />
          Showing
          <span className="font-bold text-slate-800">
            {filteredPurchases.length}
          </span>
          of {purchases.length} purchases
        </div>
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Purchase Records
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Track supplier orders and incoming products
            </p>
          </div>

          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Boxes size={20} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 uppercase text-[11px] tracking-wider">
                <th className="px-5 py-4 font-bold">Purchase ID</th>
                <th className="px-5 py-4 font-bold">Supplier</th>
                <th className="px-5 py-4 font-bold">Product</th>
                <th className="px-5 py-4 font-bold">Quantity</th>
                <th className="px-5 py-4 font-bold">Unit Cost</th>
                <th className="px-5 py-4 font-bold">Total</th>
                <th className="px-5 py-4 font-bold">Date</th>
                <th className="px-5 py-4 font-bold">Status</th>
                <th className="px-5 py-4 font-bold text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-16 text-center text-slate-500"
                  >
                    Loading purchases...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredPurchases.map((purchase) => (
                    <tr
                      key={purchase.id}
                      className="group hover:bg-blue-50/30 transition-colors duration-200"
                    >
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 font-bold text-blue-600">
                          <Hash size={14} />
                          {purchase.id}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                            <Truck size={17} />
                          </div>
                          <span className="font-semibold text-slate-800">
                            {purchase.supplier || "Unknown supplier"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Package size={15} className="text-slate-400" />
                          {purchase.product || "Unknown product"}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-semibold text-slate-700">
                          {purchase.quantity}
                        </span>
                        <span className="text-xs text-slate-400 ml-1">
                          units
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {formatCurrency(purchase.cost)}
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-800">
                        {formatCurrency(purchase.total_amount)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-slate-600">
                          <CalendarDays size={15} className="text-slate-400" />
                          {purchase.date}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                            purchase.status === "Received"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                              : "bg-amber-50 text-amber-700 border-amber-100"
                          }`}
                        >
                          {purchase.status === "Received" ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <Clock size={13} />
                          )}
                          {purchase.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-center items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(purchase)}
                            title="Edit purchase"
                            aria-label={`Edit purchase ${purchase.id}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all duration-200"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => deletePurchase(purchase.id)}
                            title="Delete purchase"
                            aria-label={`Delete purchase ${purchase.id}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-200"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredPurchases.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-6 py-16 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                          <ShoppingCart size={30} className="text-slate-400" />
                        </div>

                        <h3 className="text-base font-bold text-slate-700">
                          No purchases found
                        </h3>

                        <p className="text-sm text-slate-400 mt-2">
                          Try another search or create a new purchase.
                        </p>

                        <button
                          type="button"
                          onClick={openAddModal}
                          className="inline-flex items-center gap-2 mt-5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                        >
                          <Plus size={16} />
                          Add Purchase
                        </button>
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredPurchases.length > 0 && (
          <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Showing {filteredPurchases.length} purchase records
            </p>

            <div className="flex items-center gap-1 text-xs font-semibold text-blue-600">
              Purchase Management
              <ArrowUpRight size={14} />
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Purchase Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ShoppingCart size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    {editId !== null ? "Edit Purchase" : "Add New Purchase"}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {editId !== null
                      ? "Update purchase information"
                      : "Enter supplier and product details"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Supplier Dropdown */}
              <div>
                <label
                  htmlFor="purchase-supplier"
                  className="block text-sm font-semibold text-slate-700 mb-2"
                >
                  Supplier Name <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <Truck
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />

                  <select
                    id="purchase-supplier"
                    required
                    value={form.supplier_id}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        supplier_id: e.target.value,
                      }))
                    }
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                {suppliers.length === 0 && (
                  <p className="text-xs text-red-500 mt-2">
                    No suppliers found. Add a supplier first.
                  </p>
                )}
              </div>

              {/* Product Dropdown */}
              <div>
                <label
                  htmlFor="purchase-product"
                  className="block text-sm font-semibold text-slate-700 mb-2"
                >
                  Product Name <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <Package
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />

                  <select
                    id="purchase-product"
                    required
                    value={form.product_id}
                    onChange={(e) => {
                      const productId = e.target.value;
                      const product = products.find(
                        (item) => Number(item.id) === Number(productId)
                      );

                      setForm((prev) => ({
                        ...prev,
                        product_id: productId,
                        cost:
                          product && !editId
                            ? String(product.cost_price || 0)
                            : prev.cost,
                      }));
                    }}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  >
                    <option value="">Select Product</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </div>

                {products.length === 0 && (
                  <p className="text-xs text-red-500 mt-2">
                    No products found. Add a product first.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="purchase-quantity"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Quantity <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <Boxes
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="purchase-quantity"
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={form.quantity}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          quantity: e.target.value,
                        }))
                      }
                      placeholder="Enter quantity"
                      className="w-full pl-11 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="purchase-cost"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Unit Cost (Rs.) <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <Wallet
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="purchase-cost"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.cost}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          cost: e.target.value,
                        }))
                      }
                      placeholder="Enter unit cost"
                      className="w-full pl-11 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Stock information */}
              {selectedProduct && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-600">
                  Current product stock:{" "}
                  <strong>{selectedProduct.stock ?? 0} units</strong>
                </div>
              )}

              {/* Purchase Total Preview */}
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-blue-600">
                    Purchase Total
                  </p>
                  <p className="text-xs text-blue-500 mt-1">
                    Quantity × Unit Cost
                  </p>
                </div>

                <p className="text-xl font-extrabold text-blue-700">
                  {formatCurrency(
                    Number(form.quantity || 0) * Number(form.cost || 0)
                  )}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="purchase-date"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Purchase Date
                  </label>

                  <input
                    id="purchase-date"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        date: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  />
                </div>

                <div>
                  <label
                    htmlFor="purchase-status"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Purchase Status
                  </label>

                  <select
                    id="purchase-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Received">Received</option>
                  </select>
                </div>
              </div>

              {form.status === "Received" && (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg p-3">
                  When saved as Received, the purchased quantity will be added
                  to the selected product's stock.
                </p>
              )}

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
                  disabled={
                    saving || suppliers.length === 0 || products.length === 0
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
                >
                  {editId !== null ? (
                    <Pencil size={17} />
                  ) : (
                    <Plus size={18} />
                  )}

                  {saving
                    ? "Saving..."
                    : editId !== null
                      ? "Update Purchase"
                      : "Save Purchase"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Purchases;
