
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Users,
  Mail,
  Phone,
  Wallet,
  BriefcaseBusiness,
  UserRound,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import api from "../services/api";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  role: "Cashier",
  salary: "",
};

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch employees from database
  const fetchEmployees = async () => {
    try {
      setLoading(true);

      const response = await api.get("/employees/index.php");

      if (response.data.success) {
        setEmployees(
          (response.data.employees || []).map((employee) => ({
            ...employee,
            id: Number(employee.id),
            salary: Number(employee.salary || 0),
          }))
        );
      } else {
        toast.error(response.data.message || "Could not load employees.");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load employees."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const filteredEmployees = employees.filter((employee) =>
    `${employee.name} ${employee.email || ""} ${employee.phone || ""} ${employee.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalSalary = employees.reduce(
    (sum, employee) => sum + Number(employee.salary || 0),
    0
  );

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

  const averageSalary =
    employees.length > 0 ? totalSalary / employees.length : 0;

  const openAddModal = () => {
    setEditId(null);
    setForm({ ...emptyForm });
    setShowModal(true);
  };

  const openEditModal = (employee) => {
    setEditId(employee.id);

    setForm({
      name: employee.name || "",
      email: employee.email || "",
      phone: employee.phone || "",
      role: employee.role || "Cashier",
      salary: employee.salary ?? "",
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditId(null);
    setForm({ ...emptyForm });
  };

  // Add or update employee
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.phone.trim() ||
      form.salary === "" ||
      Number(form.salary) < 0
    ) {
      toast.error("Please fill all required fields correctly.");
      return;
    }

    const employeeData = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      role: form.role,
      salary: Number(form.salary),
    };

    try {
      setSaving(true);

      if (editId !== null) {
        const response = await api.put("/employees/index.php", {
          id: editId,
          ...employeeData,
        });

        if (!response.data.success) {
          throw new Error(response.data.message || "Update failed.");
        }

        toast.success("Employee updated successfully.");
      } else {
        const response = await api.post(
          "/employees/index.php",
          employeeData
        );

        if (!response.data.success) {
          throw new Error(response.data.message || "Add failed.");
        }

        toast.success("Employee added successfully.");
      }

      setShowModal(false);
      setEditId(null);
      setForm({ ...emptyForm });

      await fetchEmployees();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete employee
  const deleteEmployee = async (id) => {
    if (
      !window.confirm("Are you sure you want to delete this employee?")
    ) {
      return;
    }

    try {
      const response = await api.delete("/employees/index.php", {
        data: { id },
      });

      if (!response.data.success) {
        throw new Error(response.data.message || "Delete failed.");
      }

      toast.success("Employee deleted successfully.");
      await fetchEmployees();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Could not delete employee."
      );
    }
  };

  const roleStyles = {
    Manager: "bg-purple-50 text-purple-700 border-purple-100",
    Cashier: "bg-blue-50 text-blue-700 border-blue-100",
    Salesperson: "bg-emerald-50 text-emerald-700 border-emerald-100",
    "Stock Manager": "bg-orange-50 text-orange-700 border-orange-100",
  };

  const summaryCards = [
    {
      title: "Total Employees",
      value: employees.length,
      subtitle: "Registered team members",
      icon: Users,
      gradient: "from-blue-500 to-indigo-600",
    },
    {
      title: "Monthly Payroll",
      value: formatCurrency(totalSalary),
      subtitle: "Total monthly salaries",
      icon: Wallet,
      gradient: "from-emerald-500 to-green-600",
    },
    {
      title: "Average Salary",
      value: formatCurrency(averageSalary),
      subtitle: "Average monthly salary",
      icon: TrendingUp,
      gradient: "from-purple-500 to-violet-600",
    },
  ];

  return (
    <div className="space-y-7 animate-fade-in pb-10">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold mb-2">
            <BriefcaseBusiness size={14} />
            Team Management
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
            Employees
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Manage employee details, roles and monthly salaries.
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
          Add New Employee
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
              placeholder="Search name, email, phone or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Users size={17} className="text-blue-500" />
            Showing
            <span className="font-bold text-slate-800">
              {filteredEmployees.length}
            </span>
            of {employees.length} employees
          </div>
        </div>
      </div>

      {/* Employees Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              All Employees
            </h2>

            <p className="text-xs text-slate-400 mt-1">
              Employee directory and salary information
            </p>
          </div>

          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BriefcaseBusiness size={20} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 uppercase text-[11px] tracking-wider">
                <th className="px-6 py-4 font-bold">Employee</th>
                <th className="px-6 py-4 font-bold">Email</th>
                <th className="px-6 py-4 font-bold">Phone</th>
                <th className="px-6 py-4 font-bold">Role</th>
                <th className="px-6 py-4 font-bold">Monthly Salary</th>
                <th className="px-6 py-4 font-bold text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-slate-500">
                    Loading employees...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredEmployees.map((employee) => (
                    <tr
                      key={employee.id}
                      className="group hover:bg-blue-50/30 transition-colors duration-200"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 flex items-center justify-center font-bold text-sm group-hover:scale-105 transition-transform">
                            {employee.name
                              .split(" ")
                              .map((part) => part[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>

                          <div>
                            <p className="font-bold text-slate-800">
                              {employee.name}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              Employee #{employee.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {employee.email ? (
                          <a
                            href={`mailto:${employee.email}`}
                            className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
                          >
                            <Mail size={15} className="text-slate-400" />
                            {employee.email}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        {employee.phone ? (
                          <a
                            href={`tel:${employee.phone}`}
                            className="inline-flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
                          >
                            <Phone size={15} className="text-slate-400" />
                            {employee.phone}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                            roleStyles[employee.role] ||
                            "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          <ShieldCheck size={13} />
                          {employee.role}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-800">
                          {formatCurrency(employee.salary)}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-center items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(employee)}
                            title="Edit employee"
                            aria-label={`Edit ${employee.name}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all duration-200"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteEmployee(employee.id)}
                            title="Delete employee"
                            aria-label={`Delete ${employee.name}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-200"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredEmployees.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                          <Users size={30} className="text-slate-400" />
                        </div>

                        <h3 className="text-base font-bold text-slate-700">
                          No employees found
                        </h3>

                        <p className="text-sm text-slate-400 mt-2">
                          Try another search or add a new employee.
                        </p>

                        <button
                          type="button"
                          onClick={openAddModal}
                          className="inline-flex items-center gap-2 mt-5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                        >
                          <Plus size={16} />
                          Add Employee
                        </button>
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredEmployees.length > 0 && (
          <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Showing {filteredEmployees.length} employee records
            </p>

            <div className="flex items-center gap-1 text-xs font-semibold text-blue-600">
              Employee Directory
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
                  <Users size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    {editId !== null ? "Edit Employee" : "Add New Employee"}
                  </h2>

                  <p className="text-xs text-slate-400 mt-1">
                    {editId !== null
                      ? "Update employee information"
                      : "Enter employee details"}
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
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="employee-name"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <UserRound
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="employee-name"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="Employee name"
                      className="w-full pl-11 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="employee-phone"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Phone Number <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <Phone
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="employee-phone"
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      placeholder="03XXXXXXXXX"
                      className="w-full pl-11 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="employee-email"
                  className="block text-sm font-semibold text-slate-700 mb-2"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="employee-email"
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="employee@example.com"
                    className="w-full pl-11 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="employee-role"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Employee Role
                  </label>

                  <select
                    id="employee-role"
                    value={form.role}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        role: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  >
                    <option>Cashier</option>
                    <option>Manager</option>
                    <option>Salesperson</option>
                    <option>Stock Manager</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="employee-salary"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Monthly Salary (Rs.){" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <Wallet
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="employee-salary"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={form.salary}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          salary: e.target.value,
                        }))
                      }
                      placeholder="30000"
                      className="w-full pl-11 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                </div>
              </div>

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
                  {editId !== null ? (
                    <Pencil size={17} />
                  ) : (
                    <Plus size={18} />
                  )}

                  {saving
                    ? "Saving..."
                    : editId !== null
                      ? "Update Employee"
                      : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employees;
