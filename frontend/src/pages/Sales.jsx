
import { useEffect, useState } from "react";
import {
  Search,
  TrendingUp,
  Receipt,
  DollarSign,
  ShoppingBag,
  Eye,
  X,
  CalendarDays,
  UserRound,
  CheckCircle2,
  Clock3,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  Printer,
} from "lucide-react";

import { toast } from "react-hot-toast";
import api from "../services/api";
import ReceiptPreview from "../components/ReceiptPreview";

function Sales() {
  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [productSearch, setProductSearch] = useState("");

  const [search, setSearch] = useState("");
  const [selectedSale, setSelectedSale] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingSale, setEditingSale] = useState(null);

  const [form, setForm] = useState({
    customer_id: "",
    employee_id: "",
    product_id: "",
    quantity: 1,
    discount: 0,
    tax: 0,
    payment_method: "Cash",
    amount_paid: "",
    status: "Completed",
  });

  // =====================================
  // FETCH SALES
  // =====================================

  const fetchSales = async () => {
    try {
      setLoading(true);

      const response = await api.get("/sales/index.php");

      if (response.data.success) {
        const records = response.data.data || [];

        setSales(
          records.map((sale) => ({
            ...sale,
            id: Number(sale.id),
            items: Number(sale.items || 0),
            total: Number(sale.total || 0),
            subtotal: Number(sale.subtotal || 0),
            discount: Number(sale.discount || 0),
            tax: Number(sale.tax || 0),
            customer: sale.customer || "Walk-in Customer",
            sale_items: sale.sale_items || [],
          }))
        );
      } else {
        toast.error(response.data.message || "Unable to fetch sales.");
      }
    } catch (error) {
      console.error("Sales fetch error:", error);

      toast.error(
        error.response?.data?.message || "Failed to load sales."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // FETCH CUSTOMERS AND PRODUCTS
  // =====================================

  const fetchFormData = async ({ availableOnly = false } = {}) => {
    setProductsLoading(true);
    setProductsError("");
    const [customerResult, productResult] = await Promise.allSettled([
      api.get("/customers/index.php"),
      api.get("/products/index.php", { params: availableOnly ? { available: 1 } : {} }),
    ]);

    if (customerResult.status === "fulfilled" && customerResult.value.data.success) {
      setCustomers(customerResult.value.data.customers || customerResult.value.data.data || []);
    }

    if (productResult.status === "fulfilled" && productResult.value.data.success) {
      const loadedProducts = productResult.value.data.products || productResult.value.data.data || [];
      setProducts(loadedProducts);
      setProductsError("");
      setProductsLoading(false);
      return loadedProducts;
    }

    const error = productResult.status === "rejected"
      ? productResult.reason
      : new Error(productResult.value.data.message || "The product API did not return a product list.");
    const message = error.response?.data?.message || error.message || "Products could not be loaded. Check your login and try again.";
    console.error("Product form data error:", error);
    setProducts([]);
    setProductsError(message);
    setProductsLoading(false);
    toast.error(message);
    return [];
  };

  useEffect(() => {
    fetchSales();
    fetchFormData();
  }, []);

  // =====================================
  // SELECTED PRODUCT AND CALCULATIONS
  // =====================================

  const selectedProduct = products.find(
    (product) =>
      Number(product.id) === Number(form.product_id)
  );

  const availableProducts = products.filter((product) =>
    Number(product.stock) > 0 || Number(product.id) === Number(form.product_id)
  );
  const productOptionLabel = (product) => `${product.name} (${product.sku})`;

  const quantity = Math.max(
    0,
    Number(form.quantity) || 0
  );

  const subtotal = selectedProduct
    ? Math.round(Number(selectedProduct.price) * quantity * 100) / 100
    : 0;

  const discount = Math.round(Math.max(
    0,
    Number(form.discount) || 0
  ) * 100) / 100;

  const tax = Math.round(Math.max(
    0,
    Number(form.tax) || 0
  ) * 100) / 100;

  const total = Math.round(Math.max(
    0,
    subtotal - discount + tax
  ) * 100) / 100;

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // =====================================
  // RESET FORM
  // =====================================

  const resetForm = () => {
    setProductSearch("");
    setForm({
      customer_id: "",
      employee_id: "",
      product_id: "",
      quantity: 1,
      discount: 0,
      tax: 0,
      payment_method: "Cash",
      amount_paid: "",
      status: "Completed",
    });

    setEditingSale(null);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  // =====================================
  // OPEN ADD SALE FORM
  // =====================================

  const openAddForm = async () => {
    resetForm();
    await fetchFormData({ availableOnly: true });
    setShowForm(true);
  };

  // =====================================
  // CREATE OR UPDATE SALE
  // =====================================

  const handleSaveSale = async (e) => {
    e.preventDefault();

    if (!form.product_id) {
      toast.error("Please select a product.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      toast.error("Quantity must be a whole number of at least 1.");
      return;
    }

    if (!selectedProduct) {
      toast.error("Selected product was not found.");
      return;
    }

    // For edits, the old sale's stock deduction is
    // restored by the backend before checking new stock.
    const oldQuantity =
      editingSale?.status === "Completed"
        ? Number(
            editingSale.sale_items?.find(
              (item) =>
                Number(item.product_id) ===
                Number(form.product_id)
            )?.quantity || 0
          )
        : 0;

    const availableStock =
      Number(selectedProduct.stock || 0) + oldQuantity;

    if (
      form.status === "Completed" &&
      quantity > availableStock
    ) {
      toast.error("Not enough stock available.");
      return;
    }

    if (discount > subtotal) {
      toast.error("Discount cannot exceed subtotal.");
      return;
    }

    if (form.status === "Completed" && form.payment_method === "Cash" && form.amount_paid !== "" && (!Number.isFinite(Number(form.amount_paid)) || Number(form.amount_paid) < total)) {
      toast.error("Amount paid must be at least the sale total.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        id: editingSale ? editingSale.id : undefined,
        customer_id: form.customer_id || null,
        employee_id: form.employee_id || null,
        payment_method: form.payment_method,
        status: form.status,
        discount,
        tax,
        amount_paid: form.status !== "Completed" ? null : (form.payment_method === "Cash" && form.amount_paid !== "" ? Number(form.amount_paid) : total),
        items: [
          {
            product_id: Number(form.product_id),
            quantity,
          },
        ],
      };

      let response;

      if (editingSale) {
        response = await api.put(
          "/sales/index.php",
          payload
        );
      } else {
        response = await api.post(
          "/sales/index.php",
          payload
        );
      }

      if (response.data.success) {
        toast.success(
          editingSale
            ? "Sale updated successfully!"
            : "Sale created successfully!"
        );

        closeForm();

        await Promise.all([
          fetchSales(),
          fetchFormData(),
        ]);
        if (!editingSale && form.status === "Completed" && response.data.data?.sale_id) {
          await openReceipt(response.data.data.sale_id);
        }
      } else {
        toast.error(
          response.data.message || "Sale could not be saved."
        );
      }
    } catch (error) {
      console.error("Save sale error:", error);

      toast.error(
        error.response?.data?.message ||
        "Failed to save sale."
      );
    } finally {
      setSaving(false);
    }
  };

  const openReceipt = async (saleId) => {
    try {
      const response = await api.get("/sales/receipt.php", { params: { id: saleId } });
      if (!response.data.success) throw new Error(response.data.message || "Receipt could not be loaded.");
      setReceipt(response.data.receipt);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Receipt could not be loaded.");
    }
  };

  // =====================================
  // EDIT SALE
  // =====================================

  const handleEditSale = async (sale) => {
    if (!sale.sale_items || sale.sale_items.length === 0) {
      toast.error("No sale products found.");
      return;
    }

    // This form currently supports one product per sale.
    // Do not accidentally remove other products from a sale.
    if (sale.sale_items.length > 1) {
      toast.error(
        "This sale has multiple products. Multi-product editing is not supported in this form yet."
      );
      return;
    }

    const item = sale.sale_items[0];

    const loadedProducts = await fetchFormData();
    const currentProduct = loadedProducts.find((product) => Number(product.id) === Number(item.product_id));

    setEditingSale(sale);
    setProductSearch(currentProduct ? productOptionLabel(currentProduct) : "");

    setForm({
      customer_id: sale.customer_id
        ? String(sale.customer_id)
        : "",
      employee_id: sale.employee_id
        ? String(sale.employee_id)
        : "",
      product_id: String(item.product_id),
      quantity: Number(item.quantity),
      discount: Number(sale.discount || 0),
      tax: Number(sale.tax || 0),
      payment_method: sale.payment || "Cash",
      amount_paid: sale.amount_paid ?? sale.total,
      status: sale.status || "Completed",
    });

    setSelectedSale(null);
    setShowForm(true);
  };

  // =====================================
  // DELETE SALE
  // =====================================

  const handleDeleteSale = async (sale) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete Sale #${sale.id}?`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);

      const response = await api.delete(
        "/sales/index.php",
        {
          data: {
            id: sale.id,
          },
        }
      );

      if (response.data.success) {
        toast.success(
          "Sale deleted successfully. Stock restored where applicable."
        );

        setSelectedSale(null);

        await Promise.all([
          fetchSales(),
          fetchFormData(),
        ]);
      } else {
        toast.error(
          response.data.message || "Could not delete sale."
        );
      }
    } catch (error) {
      console.error("Delete sale error:", error);

      toast.error(
        error.response?.data?.message ||
        "Failed to delete sale."
      );
    } finally {
      setDeleting(false);
    }
  };

  // =====================================
  // SEARCH AND STATISTICS
  // =====================================

  const filteredSales = sales.filter((sale) =>
    `${sale.id} ${sale.customer} ${sale.payment} ${sale.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalRevenue = sales
    .filter((sale) => sale.status === "Completed")
    .reduce(
      (sum, sale) => sum + sale.total,
      0
    );

  const completedSales = sales.filter(
    (sale) => sale.status === "Completed"
  ).length;

  const totalItems = sales.reduce(
    (sum, sale) => sum + sale.items,
    0
  );

  const stats = [
    {
      title: "Total Transactions",
      value: sales.length,
      icon: Receipt,
      color: "blue",
      note: "All recorded transactions",
    },
    {
      title: "Total Revenue",
      value: formatCurrency(totalRevenue),
      icon: DollarSign,
      color: "emerald",
      note: "Completed sales only",
    },
    {
      title: "Completed Sales",
      value: completedSales,
      icon: TrendingUp,
      color: "violet",
      note: "Successfully completed",
    },
    {
      title: "Items Sold",
      value: totalItems,
      icon: ShoppingBag,
      color: "orange",
      note: "Across all transactions",
    },
  ];

  const colorStyles = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    violet: "bg-violet-50 text-violet-600",
    orange: "bg-orange-50 text-orange-600",
  };

  const getStatusStyle = (status) => {
    if (status === "Completed") {
      return "bg-emerald-50 text-emerald-700";
    }

    if (status === "Cancelled") {
      return "bg-red-50 text-red-700";
    }

    return "bg-amber-50 text-amber-700";
  };

  const getStatusIcon = (status) => {
    if (status === "Completed") {
      return <CheckCircle2 size={13} />;
    }

    return <Clock3 size={13} />;
  };

  // =====================================
  // UI
  // =====================================

  return (
    <div className="min-h-screen space-y-7 pb-8 animate-fade-in">

      {/* PAGE HEADING */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />

            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Sales Overview
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">
            Sales Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track transactions, monitor revenue, and review sales activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <CalendarDays size={18} className="text-blue-600" />

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sales Records
              </p>

              <p className="text-sm font-semibold text-slate-700">
                All Transactions
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              fetchSales();
              fetchFormData();
            }}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 shadow-sm hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Add New Sale
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>

                  <h2 className="mt-3 text-2xl font-extrabold text-slate-800">
                    {loading ? "..." : stat.value}
                  </h2>

                  <p className="mt-3 text-xs text-slate-400">
                    {stat.note}
                  </p>
                </div>

                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${colorStyles[stat.color]}`}
                >
                  <Icon size={23} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* SALES TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Recent Transactions
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              View and manage your recorded sales
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              placeholder="Search transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Sale ID</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Items</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">Total Amount</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-16 text-center"
                  >
                    Loading sales...
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="transition-colors hover:bg-blue-50/40"
                  >
                    <td className="px-5 py-4 font-bold text-blue-600">
                      #{sale.id}
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-700">
                      {sale.customer}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {sale.date}
                    </td>

                    <td className="px-5 py-4">
                      {sale.items}
                    </td>

                    <td className="px-5 py-4">
                      {sale.payment}
                    </td>

                    <td className="px-5 py-4 font-bold">
                      {formatCurrency(sale.total)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(sale.status)}`}
                      >
                        {getStatusIcon(sale.status)}
                        {sale.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelectedSale(sale)}
                          className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-600 hover:bg-blue-600 hover:text-white"
                          title="View Sale"
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          onClick={() => openReceipt(sale.id)}
                          className="rounded-lg border border-emerald-100 bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                          title="Reprint Receipt / Download PDF"
                        >
                          <Printer size={15} />
                        </button>

                        <button
                          onClick={() => handleEditSale(sale)}
                          className="rounded-lg border border-amber-100 bg-amber-50 p-2 text-amber-600 hover:bg-amber-500 hover:text-white"
                          title="Edit Sale"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => handleDeleteSale(sale)}
                          disabled={deleting}
                          className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-600 hover:text-white disabled:opacity-50"
                          title="Delete Sale"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}

              {!loading && filteredSales.length === 0 && (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-16 text-center text-slate-500"
                  >
                    <Search
                      size={25}
                      className="mx-auto mb-3"
                    />

                    <p className="font-semibold">
                      No sales found
                    </p>

                    <p className="mt-1 text-xs">
                      Add a new sale to get started.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
          Showing {filteredSales.length} of {sales.length} transactions
        </div>
      </div>

      {/* ADD / EDIT SALE MODAL */}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveSale}
            className="my-6 w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between rounded-t-2xl bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-5 text-white">
              <div>
                <p className="text-xs text-blue-100">
                  {editingSale ? "UPDATE TRANSACTION" : "NEW TRANSACTION"}
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  {editingSale
                    ? `Edit Sale #${editingSale.id}`
                    : "Create New Sale"}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg bg-white/15 p-2 hover:bg-white/25"
              >
                <X size={19} />
              </button>
            </div>

            <div className="grid gap-4 p-6 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-600">
                Customer

                <select
                  value={form.customer_id}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      customer_id: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                >
                  <option value="">
                    Walk-in Customer
                  </option>

                  {customers.map((customer) => (
                    <option
                      key={customer.id}
                      value={customer.id}
                    >
                      {customer.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-semibold text-slate-600">
                Product

                <input
                  type="search"
                  list="sales-available-products"
                  value={productSearch}
                  disabled={productsLoading}
                  autoComplete="off"
                  placeholder={productsLoading ? "Loading available products..." : "Search product name or SKU..."}
                  onChange={(e) => {
                    const value = e.target.value;
                    const matched = availableProducts.find((product) => productOptionLabel(product) === value);
                    setProductSearch(value);
                    setForm((previous) => ({ ...previous, product_id: matched ? String(matched.id) : "" }));
                  }}
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                  aria-label="Search and select a product"
                />
                <datalist id="sales-available-products">
                  {availableProducts.map((product) => (
                    <option key={product.id} value={productOptionLabel(product)}>
                      {formatCurrency(product.price)} - {product.stock} in stock
                    </option>
                  ))}
                </datalist>
                {productsError ? (
                  <span className="mt-1 block text-xs font-normal text-red-600">
                    {productsError}{" "}
                    <button type="button" onClick={() => fetchFormData({ availableOnly: true })} className="font-semibold underline">Retry</button>
                  </span>
                ) : !productsLoading && availableProducts.length === 0 ? (
                  <span className="mt-1 block text-xs font-normal text-amber-700">No products with available stock were found for this store.</span>
                ) : (
                  <span className="mt-1 block text-xs font-normal text-slate-500">Search by product name or SKU. Only products with stock are listed.</span>
                )}
              </label>

              <label className="text-sm font-semibold text-slate-600">
                Quantity

                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.quantity}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      quantity: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                />
              </label>

              <label className="text-sm font-semibold text-slate-600">
                Payment Method

                <select
                  value={form.payment_method}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      payment_method: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              {form.payment_method === "Cash" && form.status === "Completed" && (
                <label className="text-sm font-semibold text-slate-600">
                  Amount Paid
                  <input
                    type="number"
                    min={total}
                    step="0.01"
                    value={form.amount_paid}
                    onChange={(e) => setForm({ ...form, amount_paid: e.target.value })}
                    placeholder={total.toFixed(2)}
                    className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                  />
                  <span className="mt-1 block text-xs font-normal text-slate-500">Leave blank for exact payment. Change: {formatCurrency(Math.max(0, Number(form.amount_paid || total) - total))}</span>
                </label>
              )}

              <label className="text-sm font-semibold text-slate-600">
                Discount (Rs.)

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.discount}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      discount: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                />
              </label>

              <label className="text-sm font-semibold text-slate-600">
                Tax (Rs.)

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.tax}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      tax: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                />
              </label>

              <label className="text-sm font-semibold text-slate-600 sm:col-span-2">
                Sale Status

                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value,
                    })
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"
                >
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </label>

              {/* TOTAL PREVIEW */}

              <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                <div className="flex justify-between text-sm text-slate-500">
                  <span>Unit Price</span>

                  <span>
                    {formatCurrency(selectedProduct?.price || 0)}
                  </span>
                </div>

                <div className="mt-2 flex justify-between text-sm text-slate-500">
                  <span>Subtotal</span>

                  <span>
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                <div className="mt-2 flex justify-between text-sm text-slate-500">
                  <span>Discount</span>

                  <span>
                    {formatCurrency(discount)}
                  </span>
                </div>

                <div className="mt-2 flex justify-between text-sm text-slate-500">
                  <span>Tax</span>

                  <span>
                    {formatCurrency(tax)}
                  </span>
                </div>

                <div className="mt-3 flex justify-between border-t pt-3 text-lg font-extrabold text-blue-700">
                  <span>Total Amount</span>

                  <span>
                    {formatCurrency(total)}
                  </span>
                </div>

                {selectedProduct && (
                  <p className="mt-2 text-xs text-slate-500">
                    Available stock: {selectedProduct.stock}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingSale
                  ? "Update Sale"
                  : "Save Sale"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW SALE DETAILS MODAL */}

      {selectedSale && (
        <div
          onClick={() => setSelectedSale(null)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="my-6 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-5 text-white">
              <div>
                <p className="text-xs text-blue-100">
                  TRANSACTION DETAILS
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Sale #{selectedSale.id}
                </h2>
              </div>

              <button
                onClick={() => setSelectedSale(null)}
                className="rounded-lg bg-white/15 p-2 hover:bg-white/25"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                <UserRound size={24} className="text-blue-600" />

                <div>
                  <p className="text-xs text-slate-400">
                    Customer
                  </p>

                  <p className="font-bold">
                    {selectedSale.customer}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border p-3">
                  <p className="text-xs text-slate-400">Date</p>
                  <p className="mt-1 font-semibold">{selectedSale.date}</p>
                </div>

                <div className="rounded-xl border p-3">
                  <p className="text-xs text-slate-400">Items</p>
                  <p className="mt-1 font-semibold">{selectedSale.items}</p>
                </div>

                <div className="rounded-xl border p-3">
                  <p className="text-xs text-slate-400">Payment</p>
                  <p className="mt-1 font-semibold">{selectedSale.payment}</p>
                </div>

                <div className="rounded-xl border p-3">
                  <p className="text-xs text-slate-400">Status</p>
                  <p className="mt-1 font-semibold">{selectedSale.status}</p>
                </div>
              </div>

              {/* PRODUCT DETAILS */}

              <div className="rounded-xl border border-slate-100 p-4">
                <h3 className="mb-3 font-bold text-slate-800">
                  Products Sold
                </h3>

                {selectedSale.sale_items?.length > 0 ? (
                  <div className="space-y-3">
                    {selectedSale.sale_items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                      >
                        <div>
                          <p className="font-semibold text-slate-700">
                            {item.product_name}
                          </p>

                          <p className="text-xs text-slate-400">
                            {item.quantity} × {formatCurrency(item.unit_price)}
                          </p>
                        </div>

                        <p className="font-bold text-slate-800">
                          {formatCurrency(item.subtotal)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">
                    No product details available.
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-xs font-semibold text-blue-500">
                  TOTAL SALE AMOUNT
                </p>

                <p className="mt-2 text-3xl font-extrabold text-blue-700">
                  {formatCurrency(selectedSale.total)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => openReceipt(selectedSale.id)}
                  className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  <Printer size={16} /> Print / Reprint Receipt
                </button>
                <button
                  onClick={() => handleEditSale(selectedSale)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 font-semibold text-white hover:bg-amber-600"
                >
                  <Pencil size={16} />
                  Edit Sale
                </button>

                <button
                  onClick={() => handleDeleteSale(selectedSale)}
                  disabled={deleting}
                  className="flex items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  {deleting ? "Deleting..." : "Delete Sale"}
                </button>
              </div>

              <button
                onClick={() => setSelectedSale(null)}
                className="w-full rounded-xl bg-slate-900 py-3 font-semibold text-white hover:bg-blue-600"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      <ReceiptPreview receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

export default Sales;
