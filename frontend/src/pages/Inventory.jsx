
import { useEffect, useState } from "react";
import {
  Search,
  Package,
  AlertTriangle,
  Boxes,
  ArrowUpCircle,
  ArrowDownCircle,
  X,
  Warehouse,
  CheckCircle2,
  Ban,
  Filter,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import api from "../services/api";

function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState("");
  const [action, setAction] = useState("add");

  const fetchInventory = async () => {
    try {
      const response = await api.get("/inventory/index.php");
      if (!response.data.success) throw new Error(response.data.message || "Could not load inventory.");
      setInventory((response.data.inventory || []).map((item) => ({
        ...item,
        id: Number(item.id),
        stock: Number(item.stock),
        minStock: Number(item.minStock),
        category: item.category || "Uncategorized",
      })));
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not load inventory.");
    }
  };

  useEffect(() => { fetchInventory(); }, []);

  const lowStock = inventory.filter(
    (item) => item.stock > 0 && item.stock <= item.minStock
  ).length;

  const outOfStock = inventory.filter(
    (item) => item.stock <= 0
  ).length;

  const totalStock = inventory.reduce(
    (sum, item) => sum + item.stock,
    0
  );

  const getStatus = (item) => {
    if (item.stock <= 0) return "Out of Stock";
    if (item.stock <= item.minStock) return "Low Stock";
    return "In Stock";
  };

  const filteredInventory = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || getStatus(item) === filter;

    return matchesSearch && matchesFilter;
  });

  const openAdjustment = (product, type) => {
    setSelectedProduct(product);
    setAction(type);
    setQuantity("");
  };

  const handleAdjustment = async (e) => {
    e.preventDefault();

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount <= 0) {
      toast.error("Enter a valid positive quantity");
      return;
    }

    if (action === "remove" && amount > selectedProduct.stock) {
      toast.error("Insufficient stock quantity");
      return;
    }

    try {
      const response = await api.post("/inventory/index.php", {
        product_id: selectedProduct.id,
        quantity: amount,
        action,
      });
      if (!response.data.success) throw new Error(response.data.message || "Stock adjustment failed.");
      await fetchInventory();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Stock adjustment failed.");
      return;
    }

    toast.success(
      action === "add"
        ? "Stock increased successfully"
        : "Stock decreased successfully"
    );

    setSelectedProduct(null);
    setQuantity("");
  };

  return (
    <div className="space-y-7 animate-fade-in">
      <Toaster position="top-right" />

      {/* Page Heading */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full mb-3">
            <Warehouse size={14} />
            Stock Management
          </span>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
            Inventory Management
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Monitor and manage your available stock.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-100 rounded-xl px-4 py-3 shadow-sm">
          <Boxes size={19} className="text-blue-600" />
          <span className="text-sm font-semibold text-slate-700">
            Stock Overview
          </span>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

        {/* Total Products */}
        <div className="group relative overflow-hidden bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute -right-7 -top-7 w-28 h-28 rounded-full bg-blue-50 group-hover:scale-150 transition-transform duration-500" />

          <div className="relative flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Products
              </p>
              <h2 className="text-3xl font-extrabold text-slate-800 mt-3">
                {inventory.length}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Registered items
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300">
              <Package size={23} className="text-white" />
            </div>
          </div>
        </div>

        {/* Total Stock */}
        <div className="group relative overflow-hidden bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute -right-7 -top-7 w-28 h-28 rounded-full bg-emerald-50 group-hover:scale-150 transition-transform duration-500" />

          <div className="relative flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Stock Units
              </p>
              <h2 className="text-3xl font-extrabold text-emerald-600 mt-3">
                {totalStock.toLocaleString()}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Available units
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300">
              <Boxes size={23} className="text-white" />
            </div>
          </div>
        </div>

        {/* Low Stock */}
        <div className="group relative overflow-hidden bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute -right-7 -top-7 w-28 h-28 rounded-full bg-orange-50 group-hover:scale-150 transition-transform duration-500" />

          <div className="relative flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Low Stock Products
              </p>
              <h2 className="text-3xl font-extrabold text-orange-500 mt-3">
                {lowStock}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Require restocking
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300">
              <AlertTriangle size={23} className="text-white" />
            </div>
          </div>
        </div>

        {/* Out of Stock */}
        <div className="group relative overflow-hidden bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute -right-7 -top-7 w-28 h-28 rounded-full bg-red-50 group-hover:scale-150 transition-transform duration-500" />

          <div className="relative flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Out of Stock
              </p>
              <h2 className="text-3xl font-extrabold text-red-600 mt-3">
                {outOfStock}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Items unavailable
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg shadow-red-500/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300">
              <Ban size={23} className="text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">

          <div className="relative flex-1 min-w-52">
            <Search
              size={19}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or SKU..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-sm focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 transition-all"
            />
          </div>

          <div className="relative">
            <Filter
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-8 py-3 text-sm text-slate-700 focus:bg-white focus:border-blue-400 min-w-48"
            >
              <option value="All">All Stock</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">

        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="font-bold text-lg text-slate-800">
              Inventory List
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Showing {filteredInventory.length} of {inventory.length} products
            </p>
          </div>

          <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
            Stock Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4 font-semibold">Product</th>
                <th className="p-4 font-semibold">SKU</th>
                <th className="p-4 font-semibold">Category</th>
                <th className="p-4 font-semibold">Available Stock</th>
                <th className="p-4 font-semibold">Minimum Stock</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredInventory.map((item) => {
                const status = getStatus(item);

                return (
                  <tr
                    key={item.id}
                    className="border-t border-slate-100 hover:bg-blue-50/40 transition-colors duration-200"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Package size={20} />
                        </div>
                        <span className="font-semibold text-slate-800">
                          {item.name}
                        </span>
                      </div>
                    </td>

                    <td className="p-4 text-slate-500 font-medium">
                      {item.sku}
                    </td>

                    <td className="p-4 text-slate-600">
                      {item.category}
                    </td>

                    <td className="p-4">
                      <span className="font-bold text-slate-800">
                        {item.stock}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">
                        units
                      </span>
                    </td>

                    <td className="p-4 text-slate-600">
                      {item.minStock}
                    </td>

                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                          status === "In Stock"
                            ? "bg-green-50 text-green-700"
                            : status === "Low Stock"
                            ? "bg-orange-50 text-orange-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            status === "In Stock"
                              ? "bg-green-500"
                              : status === "Low Stock"
                              ? "bg-orange-500"
                              : "bg-red-500"
                          }`}
                        />
                        {status}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openAdjustment(item, "add")}
                          title="Increase stock"
                          className="w-9 h-9 flex items-center justify-center text-green-600 hover:bg-green-50 rounded-lg hover:scale-110 transition-all duration-200"
                        >
                          <ArrowUpCircle size={19} />
                        </button>

                        <button
                          onClick={() => openAdjustment(item, "remove")}
                          title="Decrease stock"
                          disabled={item.stock <= 0}
                          className="w-9 h-9 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg hover:scale-110 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowDownCircle size={19} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredInventory.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Package size={38} className="text-slate-300" />
                      <p className="font-semibold text-slate-600">
                        No inventory products found
                      </p>
                      <p className="text-sm text-slate-400">
                        Try changing your search or filter.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/70">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {action === "add" ? "Increase Stock" : "Decrease Stock"}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Adjust product inventory quantity.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50 transition-all"
              >
                <X size={21} />
              </button>
            </div>

            {/* Adjustment Form */}
            <form onSubmit={handleAdjustment} className="p-6 space-y-5">

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Selected Product
                </p>

                <p className="font-bold text-slate-800 mt-2">
                  {selectedProduct.name}
                </p>

                <p className="text-sm text-slate-500 mt-1">
                  SKU: {selectedProduct.sku}
                </p>

                <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-200">
                  <span className="text-sm text-slate-500">
                    Current Stock
                  </span>
                  <span className="text-lg font-extrabold text-slate-800">
                    {selectedProduct.stock} units
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Quantity
                </label>

                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  autoFocus
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="border border-slate-200 px-5 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={`flex items-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-semibold shadow-lg transition-all hover:-translate-y-0.5 ${
                    action === "add"
                      ? "bg-gradient-to-r from-green-500 to-emerald-600 shadow-green-500/20"
                      : "bg-gradient-to-r from-red-500 to-rose-600 shadow-red-500/20"
                  }`}
                >
                  {action === "add" ? (
                    <CheckCircle2 size={17} />
                  ) : (
                    <ArrowDownCircle size={17} />
                  )}

                  {action === "add" ? "Add Stock" : "Remove Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;
