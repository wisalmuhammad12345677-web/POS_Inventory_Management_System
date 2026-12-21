
import { useEffect, useState } from "react";
import api from "../services/api";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  X,
  Boxes,
  CircleAlert,
  Filter,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

const emptyForm = {
  name: "",
  category_id: "",
  price: "",
  cost_price: "0",
  stock: "",
  low_stock_limit: "10",
  sku: "",
};

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Fetch products
  const fetchProducts = async () => {
    try {
      const response = await api.get("/products/index.php");

      if (response.data.success) {
        setProducts(
          (response.data.products || []).map((product) => ({
            ...product,
            id: Number(product.id),
            price: Number(product.price),
            stock: Number(product.stock),
            cost_price: Number(product.cost_price || 0),
            low_stock_limit: Number(product.low_stock_limit || 10),
            category_id: product.category_id
              ? Number(product.category_id)
              : "",
            category: product.category_name || "Uncategorized",
          }))
        );
      }
    } catch (error) {
      console.error("Fetch Products Error:", error);
      toast.error("Failed to load products");
    }
  };

  // Fetch categories from database
  const fetchCategories = async () => {
    try {
      const response = await api.get("/categories/index.php");

      if (response.data.success) {
        setCategories(response.data.categories || []);
      }
    } catch (error) {
      console.error("Fetch Categories Error:", error);
      toast.error("Failed to load categories");
    }
  };

  // Initial loading
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchProducts(), fetchCategories()]);
      setLoading(false);
    };

    loadData();
  }, []);

  // Search and category filtering
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      String(product.sku || "").toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  const totalStock = products.reduce(
    (total, product) => total + product.stock,
    0
  );

  const lowStockCount = products.filter(
    (product) => product.stock < product.low_stock_limit
  ).length;

  // Open Add Modal
  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  // Open Edit Modal
  const openEditModal = (product) => {
    setEditingId(product.id);

    setForm({
      name: product.name || "",
      category_id: product.category_id
        ? String(product.category_id)
        : "",
      price: String(product.price),
      cost_price: String(product.cost_price),
      stock: String(product.stock),
      low_stock_limit: String(product.low_stock_limit),
      sku: product.sku || "",
    });

    setShowModal(true);
  };

  // Add or Edit Product
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.sku.trim() ||
      form.price === "" ||
      form.stock === "" ||
      !Number.isFinite(Number(form.price)) ||
      !Number.isFinite(Number(form.cost_price)) ||
      !Number.isInteger(Number(form.stock)) ||
      !Number.isInteger(Number(form.low_stock_limit)) ||
      Number(form.price) < 0 ||
      Number(form.cost_price) < 0 ||
      Number(form.stock) < 0 ||
      Number(form.low_stock_limit) < 0
    ) {
      toast.error("Please enter valid product details");
      return;
    }

    const duplicateSku = products.some(
      (product) =>
        String(product.sku).toLowerCase() ===
          form.sku.trim().toLowerCase() &&
        String(product.id) !== String(editingId)
    );

    if (duplicateSku) {
      toast.error("This SKU already exists");
      return;
    }

    const productData = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      price: Number(form.price),
      cost_price: Number(form.cost_price),
      stock: Number(form.stock),
      low_stock_limit: Number(form.low_stock_limit),
      category_id: form.category_id
        ? Number(form.category_id)
        : null,
    };

    try {
      setSaving(true);

      let response;

      if (editingId !== null) {
        response = await api.put("/products/index.php", {
          id: editingId,
          ...productData,
        });
      } else {
        response = await api.post(
          "/products/index.php",
          productData
        );
      }

      if (response.data.success) {
        toast.success(
          editingId !== null
            ? "Product updated successfully"
            : "Product added successfully"
        );

        setShowModal(false);
        setForm(emptyForm);
        setEditingId(null);

        await fetchProducts();
      }
    } catch (error) {
      console.error("Save Product Error:", error);

      toast.error(
        error.response?.data?.message || "Failed to save product"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete Product
  const deleteProduct = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);

      const response = await api.delete("/products/index.php", {
        data: { id },
      });

      if (response.data.success) {
        toast.success("Product deleted successfully");
        await fetchProducts();
      }
    } catch (error) {
      console.error("Delete Product Error:", error);

      toast.error(
        error.response?.data?.message || "Failed to delete product"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-7 animate-fade-in">
      <Toaster position="top-right" />

      {/* Page Heading */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full">
              Inventory Management
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
            Products Management
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Manage your products, prices and stock in one place.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-3 rounded-xl font-semibold text-sm shadow-lg transition-all"
        >
          <Plus size={19} />
          Add Product
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Products
              </p>
              <h2 className="text-3xl font-extrabold text-slate-800 mt-3">
                {products.length}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Registered products
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center">
              <Package size={23} className="text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Stock Units
              </p>
              <h2 className="text-3xl font-extrabold text-emerald-600 mt-3">
                {totalStock.toLocaleString()}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Units available
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Boxes size={23} className="text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Low Stock Items
              </p>
              <h2 className="text-3xl font-extrabold text-orange-500 mt-3">
                {lowStockCount}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Products below their stock limit
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-orange-500 flex items-center justify-center">
              <CircleAlert size={23} className="text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-52">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={19}
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or SKU..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-sm"
            />
          </div>

          <div className="relative">
            <Filter
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-8 py-3 text-sm text-slate-700 min-w-44"
            >
              <option value="All">All Categories</option>

              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              All Products
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Showing {filteredProducts.length} of {products.length} products
            </p>
          </div>

          <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
            Product List
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead>
              <tr className="bg-slate-50 text-slate-500">
                <th className="p-4 font-semibold">Product</th>
                <th className="p-4 font-semibold">SKU</th>
                <th className="p-4 font-semibold">Category</th>
                <th className="p-4 font-semibold">Price</th>
                <th className="p-4 font-semibold">Stock</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-12 text-center">
                    Loading products...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="border-t border-slate-100 hover:bg-blue-50/40"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <Package size={20} />
                          </div>
                          <span className="font-semibold text-slate-800">
                            {product.name}
                          </span>
                        </div>
                      </td>

                      <td className="p-4 text-slate-500 font-medium">
                        {product.sku}
                      </td>

                      <td className="p-4 text-slate-600">
                        {product.category}
                      </td>

                      <td className="p-4 font-bold text-slate-800">
                        Rs. {product.price.toLocaleString()}
                      </td>

                      <td className="p-4 font-semibold text-slate-700">
                        {product.stock}
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                            product.stock < product.low_stock_limit
                              ? "bg-red-50 text-red-600"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              product.stock < product.low_stock_limit
                                ? "bg-red-500"
                                : "bg-green-500"
                            }`}
                          />
                          {product.stock < product.low_stock_limit
                            ? "Low Stock"
                            : "In Stock"}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="w-9 h-9 flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"
                            title="Edit product"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => deleteProduct(product.id)}
                            disabled={deletingId === product.id}
                            className="w-9 h-9 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-50 disabled:opacity-40"
                            title="Delete product"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan="7" className="p-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <Package size={38} className="text-slate-300" />
                          <p className="font-semibold text-slate-600">
                            No products found
                          </p>
                          <p className="text-sm text-slate-400">
                            Try changing your search or category filter.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!saving) setShowModal(false);
          }}
        >
          <div
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-y-auto max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/70">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editingId !== null ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your product information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50"
              >
                <X size={21} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Product Name
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Enter product name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  SKU
                </label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) =>
                    setForm({ ...form, sku: e.target.value })
                  }
                  placeholder="Enter unique SKU"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Category
                </label>
                <select
                  value={form.category_id}
                  onChange={(e) =>
                    setForm({ ...form, category_id: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Selling Price (Rs.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    placeholder="1500"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Cost Price (Rs.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.cost_price}
                    onChange={(e) =>
                      setForm({ ...form, cost_price: e.target.value })
                    }
                    placeholder="1000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    placeholder="25"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Low Stock Alert
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.low_stock_limit}
                    onChange={(e) =>
                      setForm({ ...form, low_stock_limit: e.target.value })
                    }
                    placeholder="10"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                  />
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setForm(emptyForm);
                    setEditingId(null);
                  }}
                  className="px-5 py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-sm font-semibold disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Update Product"
                    : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
