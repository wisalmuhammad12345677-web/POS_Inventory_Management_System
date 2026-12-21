
import { useEffect, useState } from "react";
import api from "../services/api";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Tags,
  X,
  Package,
  Layers,
  FolderOpen,
} from "lucide-react";

import toast, { Toaster } from "react-hot-toast";

function Categories() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch categories from database
  const fetchCategories = async () => {
    try {
      setLoading(true);

      const response = await api.get("/categories/index.php");

      if (response.data.success) {
        setCategories(
          response.data.categories.map((category) => ({
            ...category,
            products: Number(category.products),
          }))
        );
      }
    } catch (error) {
      console.error("Fetch Categories Error:", error);

      toast.error(
        error.response?.data?.message || "Failed to load categories"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Search categories
  const filteredCategories = categories.filter((category) => {
    const name = (category.name || "").toLowerCase();
    const description = (category.description || "").toLowerCase();
    const searchText = search.toLowerCase();

    return (
      name.includes(searchText) ||
      description.includes(searchText)
    );
  });

  // Calculate total products
  const totalProducts = categories.reduce(
    (sum, category) => sum + category.products,
    0
  );

  // Open Add Modal
  const openAdd = () => {
    setEditingId(null);

    setForm({
      name: "",
      description: "",
    });

    setShowModal(true);
  };

  // Open Edit Modal
  const openEdit = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name,
      description: category.description || "",
    });

    setShowModal(true);
  };

  // Add or Update Category
  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();
    const description = form.description.trim();

    if (!name) {
      toast.error("Category name is required");
      return;
    }

    if (name.length > 100) {
      toast.error("Category name must be under 100 characters");
      return;
    }

    const duplicate = categories.some(
      (category) =>
        category.name.toLowerCase() === name.toLowerCase() &&
        String(category.id) !== String(editingId)
    );

    if (duplicate) {
      toast.error("Category already exists");
      return;
    }

    const categoryData = {
      name,
      description,
    };

    try {
      setSaving(true);

      let response;

      if (editingId !== null) {
        // Update category
        response = await api.put("/categories/index.php", {
          id: editingId,
          ...categoryData,
        });
      } else {
        // Add category
        response = await api.post(
          "/categories/index.php",
          categoryData
        );
      }

      if (response.data.success) {
        toast.success(
          editingId !== null
            ? "Category updated successfully"
            : "Category added successfully"
        );

        await fetchCategories();

        setShowModal(false);

        setForm({
          name: "",
          description: "",
        });

        setEditingId(null);
      }
    } catch (error) {
      console.error("Save Category Error:", error);

      toast.error(
        error.response?.data?.message ||
          "Failed to save category"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete Category
  const deleteCategory = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this category?"
    );

    if (!confirmed) return;

    try {
      const response = await api.delete(
        "/categories/index.php",
        {
          data: { id },
        }
      );

      if (response.data.success) {
        toast.success("Category deleted successfully");
        await fetchCategories();
      }
    } catch (error) {
      console.error("Delete Category Error:", error);

      toast.error(
        error.response?.data?.message ||
          "Failed to delete category"
      );
    }
  };

  return (
    <div className="space-y-7 animate-fade-in">
      <Toaster position="top-right" />

      {/* Page Heading */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full mb-3">
            <FolderOpen size={14} />
            Inventory Management
          </span>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
            Categories Management
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Organize and manage your product categories.
          </p>
        </div>

        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/20 hover:-translate-y-1 hover:shadow-blue-500/40 transition-all duration-300"
        >
          <Plus size={19} />
          Add Category
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

        {/* Total Categories */}
        <div className="group relative overflow-hidden bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute -right-7 -top-7 w-28 h-28 rounded-full bg-blue-50 group-hover:scale-150 transition-transform duration-500" />

          <div className="relative flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Categories
              </p>

              <h2 className="text-3xl font-extrabold text-slate-800 mt-3">
                {categories.length}
              </h2>

              <p className="text-xs text-slate-400 mt-2">
                Available categories
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300">
              <Tags size={23} className="text-white" />
            </div>
          </div>
        </div>

        {/* Total Products */}
        <div className="group relative overflow-hidden bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute -right-7 -top-7 w-28 h-28 rounded-full bg-emerald-50 group-hover:scale-150 transition-transform duration-500" />

          <div className="relative flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Products in Categories
              </p>

              <h2 className="text-3xl font-extrabold text-emerald-600 mt-3">
                {totalProducts}
              </h2>

              <p className="text-xs text-slate-400 mt-2">
                Total assigned products
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300">
              <Package size={23} className="text-white" />
            </div>
          </div>
        </div>

        {/* Average Products */}
        <div className="group relative overflow-hidden bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
          <div className="absolute -right-7 -top-7 w-28 h-28 rounded-full bg-purple-50 group-hover:scale-150 transition-transform duration-500" />

          <div className="relative flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Average Products
              </p>

              <h2 className="text-3xl font-extrabold text-purple-600 mt-3">
                {categories.length
                  ? Math.round(totalProducts / categories.length)
                  : 0}
              </h2>

              <p className="text-xs text-slate-400 mt-2">
                Products per category
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300">
              <Layers size={23} className="text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h2 className="font-bold text-slate-800">
              Find a Category
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Search by category name or description.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search
              size={19}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-sm focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Categories Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">

        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="font-bold text-lg text-slate-800">
              All Categories
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Showing {filteredCategories.length} of {categories.length} categories
            </p>
          </div>

          <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
            Category List
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4 font-semibold">Category</th>
                <th className="p-4 font-semibold">Description</th>
                <th className="p-4 font-semibold">Products</th>
                <th className="p-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="p-12 text-center text-slate-500">
                    Loading categories...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredCategories.map((category) => (
                    <tr
                      key={category.id}
                      className="border-t border-slate-100 hover:bg-blue-50/40 transition-colors duration-200"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <Tags size={20} />
                          </div>

                          <span className="font-semibold text-slate-800">
                            {category.name}
                          </span>
                        </div>
                      </td>

                      <td className="p-4 text-slate-500 max-w-xs truncate">
                        {category.description || "No description"}
                      </td>

                      <td className="p-4">
                        <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full text-xs font-semibold">
                          <Package size={13} />
                          {category.products}
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEdit(category)}
                            title="Edit category"
                            className="w-9 h-9 flex items-center justify-center text-blue-600 hover:bg-blue-50 rounded-lg hover:scale-110 transition-all duration-200"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => deleteCategory(category.id)}
                            title="Delete category"
                            className="w-9 h-9 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg hover:scale-110 transition-all duration-200"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredCategories.length === 0 && (
                    <tr>
                      <td colSpan="4" className="p-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <Tags size={38} className="text-slate-300" />

                          <p className="font-semibold text-slate-600">
                            No categories found
                          </p>

                          <p className="text-sm text-slate-400">
                            Try another search term.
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
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => {
            if (!saving) setShowModal(false);
          }}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >

            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/70">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editingId !== null ? "Edit Category" : "Add New Category"}
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Enter category information below.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowModal(false)}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50 transition-all"
              >
                <X size={21} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Category Name
                </label>

                <input
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Enter category name"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Description
                </label>

                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Enter category description"
                  rows="4"
                  className="w-full resize-none bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:bg-white focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 transition-all"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setShowModal(false);
                    setForm({ name: "", description: "" });
                    setEditingId(null);
                  }}
                  className="px-5 py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 transition-all disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Update Category"
                    : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Categories;
