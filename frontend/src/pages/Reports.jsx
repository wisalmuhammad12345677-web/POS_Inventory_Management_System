
import { useEffect, useState } from "react";
import {
  TrendingUp,
  ShoppingCart,
  Package,
  DollarSign,
  Download,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import toast from "react-hot-toast";
import api from "../services/api";

const COLORS = ["#2563eb", "#14b8a6", "#f97316", "#8b5cf6", "#e11d48"];

function Reports() {
  const [period, setPeriod] = useState("weekly");
  const [report, setReport] = useState({ summary: {}, sales_chart: [], payment_methods: [] });

  useEffect(() => {
    let active = true;
    api.get("/reports/index.php", { params: { period } })
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || "Could not load report.");
        if (active) setReport(data);
      })
      .catch((error) => toast.error(error.response?.data?.message || error.message || "Could not load report."));
    return () => { active = false; };
  }, [period]);

  const totalSales = Number(report.summary.revenue || 0);
  const bucketDivisor = Math.max(1, report.sales_chart.length);
  const dailyDivisor = period === "yearly"
    ? Math.max(1, Math.ceil((Date.now() - new Date(report.from || `${new Date().getFullYear()}-01-01`).getTime()) / 86400000) + 1)
    : bucketDivisor;

  const handleExport = () => {
    const csvRows = [
      ["Day", "Sales (Rs.)"],
      ...report.sales_chart.map((item) => [item.date, item.sales]),
    ];

    const csv = csvRows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "sales-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Analyze your sales, purchases and business performance.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Download size={18} />
          Export CSV
        </button>
      </div>

      {/* Period Filter */}
      <div className="flex justify-end">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-600">
              <DollarSign size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Revenue</p>
              <h2 className="text-xl font-bold text-slate-800">
                Rs. {totalSales.toLocaleString()}
              </h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-3 text-green-600">
              <TrendingUp size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Sales</p>
                <h2 className="text-xl font-bold text-slate-800">{Number(report.summary.sales || 0).toLocaleString()}</h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-3 text-purple-600">
              <ShoppingCart size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Purchases</p>
                <h2 className="text-xl font-bold text-slate-800">Rs. {Number(report.summary.purchases || 0).toLocaleString()}</h2>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-orange-100 p-3 text-orange-600">
              <Package size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Products Sold</p>
                <h2 className="text-xl font-bold text-slate-800">{Number(report.summary.products_sold || 0).toLocaleString()}</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <h2 className="mb-5 text-lg font-semibold text-slate-800">
            Sales Overview
          </h2>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.sales_chart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip
                  formatter={(value) => [
                    `Rs. ${Number(value).toLocaleString()}`,
                    "Sales",
                  ]}
                />
                <Bar
                  dataKey="sales"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-5 text-lg font-semibold text-slate-800">
            Payment Methods
          </h2>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={report.payment_methods}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label={({ name, value }) => `${name} ${value}%`}
                >
                  {report.payment_methods.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Report Information */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">
          Report Summary
        </h2>

        <div className="space-y-4 text-sm">
          <div className="flex justify-between border-b pb-3">
            <span className="text-slate-500">Selected Period</span>
            <span className="font-medium text-slate-800">{period.charAt(0).toUpperCase() + period.slice(1)} ({report.from || "-"} to {report.to || "-"})</span>
          </div>

          <div className="flex justify-between border-b pb-3">
            <span className="text-slate-500">Revenue</span>
            <span className="font-semibold text-green-600">
              Rs. {totalSales.toLocaleString()}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-slate-500">Average Daily Sales</span>
            <span className="font-semibold text-slate-800">
              Rs. {Math.round(totalSales / dailyDivisor).toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reports;
