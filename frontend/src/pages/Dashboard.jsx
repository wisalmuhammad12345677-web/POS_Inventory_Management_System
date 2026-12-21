
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DollarSign,
  ShoppingBag,
  Package,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import StatCard from "../components/StatCard";
import api from "../services/api";

function Dashboard() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState({
    stats: {
      total_revenue: 0,
      total_sales: 0,
      total_products: 0,
      low_stock_items: 0,
    },
    sales_chart: [],
    transactions: [],
    low_stock: [],
  });

  const [currency, setCurrency] = useState("PKR");
  const [loading, setLoading] = useState(true);

  // Currency symbols
  const currencySymbols = {
    PKR: "Rs.",
    USD: "$",
    EUR: "€",
    GBP: "£",
  };

  const currencySymbol = currencySymbols[currency] || currency;

  // Format currency values
  const formatCurrency = (amount) => {
    return `${currencySymbol} ${Number(amount || 0).toLocaleString(
      "en-US",
      {
        maximumFractionDigits: 2,
      }
    )}`;
  };

  // Load dashboard and store currency
  const fetchDashboard = async () => {
    setLoading(true);

    try {
      const [dashboardResult, settingsResult] = await Promise.allSettled([
        api.get("/dashboard/index.php"),
        api.get("/settings/index.php"),
      ]);

      if (
        dashboardResult.status === "fulfilled" &&
        dashboardResult.value.data.success
      ) {
        const data = dashboardResult.value.data;

        setDashboard({
          stats: data.stats || {},
          sales_chart: data.sales_chart || [],
          transactions: data.transactions || [],
          low_stock: data.low_stock || [],
        });
      } else if (dashboardResult.status === "rejected") {
        console.error(
          "Dashboard Error:",
          dashboardResult.reason
        );
      }

      if (
        settingsResult.status === "fulfilled" &&
        settingsResult.value.data.success
      ) {
        const storeCurrency =
          settingsResult.value.data.data.currency;

        setCurrency(storeCurrency || "PKR");
      } else if (settingsResult.status === "rejected") {
        console.error(
          "Settings Error:",
          settingsResult.reason
        );
      }
    } catch (error) {
      console.error("Dashboard Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const stats = [
    {
      title: "Total Revenue",
      value: formatCurrency(dashboard.stats.total_revenue),
      change: "All time",
      icon: DollarSign,
      color: "blue",
      positive: true,
    },
    {
      title: "Total Sales",
      value: Number(
        dashboard.stats.total_sales || 0
      ).toLocaleString(),
      change: "Completed sales",
      icon: ShoppingBag,
      color: "green",
      positive: true,
    },
    {
      title: "Total Products",
      value: Number(
        dashboard.stats.total_products || 0
      ).toLocaleString(),
      change: "Registered products",
      icon: Package,
      color: "purple",
      positive: true,
    },
    {
      title: "Low Stock Items",
      value: Number(
        dashboard.stats.low_stock_items || 0
      ).toLocaleString(),
      change: "Needs attention",
      icon: AlertTriangle,
      color: "orange",
      positive: false,
    },
  ];

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    );
  };

  return (
    <div className="space-y-7 animate-fade-in">

      {/* Page Heading */}
      <div className="dashboard-hero flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">
            Retail overview
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Monitor sales, stock and transactions in one place.
          </p>
        </div>

        <button
          onClick={() => navigate("/pos")}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-lg hover:-translate-y-1 transition-all"
        >
          + New Sale
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100">
          <div className="w-9 h-9 mx-auto border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm text-slate-500 mt-4">
            Loading dashboard data...
          </p>
        </div>
      ) : (
        <>
          {/* Statistics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {stats.map((item) => (
              <StatCard
                key={item.title}
                title={item.title}
                value={item.value}
                change={item.change}
                icon={item.icon}
                color={item.color}
                positive={item.positive}
              />
            ))}
          </div>

          {/* Sales Chart */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Sales Analytics
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Actual sales performance - Last 7 Days
                </p>
              </div>

              <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                <TrendingUp className="text-blue-600" size={23} />
              </div>
            </div>

            <div className="w-full h-72">
              {dashboard.sales_chart.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboard.sales_chart}>
                    <defs>
                      <linearGradient
                        id="salesColor"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#2563eb"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor="#2563eb"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="4 4"
                      vertical={false}
                      stroke="#e2e8f0"
                    />

                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                      dy={10}
                    />

                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                      tickFormatter={(value) =>
                        `${currencySymbol} ${Number(value).toLocaleString()}`
                      }
                    />

                    <Tooltip
                      formatter={(value) => [
                        formatCurrency(value),
                        "Sales",
                      ]}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                      }}
                    />

                    <Area
                      type="monotone"
                      dataKey="sales"
                      stroke="#2563eb"
                      fill="url(#salesColor)"
                      strokeWidth={3}
                      activeDot={{ r: 6 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                  No sales data available.
                </div>
              )}
            </div>
          </div>

          {/* Transactions and Stock */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* Recent Transactions */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6">
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Recent Transactions
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Latest sales activity
                  </p>
                </div>

                <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
                  Recent Sales
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-100">
                      <th className="py-3 font-semibold">Invoice</th>
                      <th className="py-3 font-semibold">Customer</th>
                      <th className="py-3 font-semibold">Date</th>
                      <th className="py-3 font-semibold">Amount</th>
                      <th className="py-3 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {dashboard.transactions.map((sale) => (
                      <tr
                        key={sale.id}
                        className="border-b border-slate-100 hover:bg-blue-50/40"
                      >
                        <td className="py-4 font-semibold text-blue-600">
                          #{sale.id}
                        </td>

                        <td className="py-4 text-slate-700 font-medium">
                          {sale.customer}
                        </td>

                        <td className="py-4 text-slate-500">
                          {formatDate(sale.date)}
                        </td>

                        <td className="py-4 font-semibold text-slate-800">
                          {formatCurrency(sale.amount)}
                        </td>

                        <td className="py-4">
                          <span
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                              sale.status === "Completed"
                                ? "bg-green-50 text-green-700"
                                : sale.status === "Pending"
                                ? "bg-yellow-50 text-yellow-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {sale.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {dashboard.transactions.length === 0 && (
                      <tr>
                        <td
                          colSpan="5"
                          className="py-10 text-center text-slate-400"
                        >
                          No transactions available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Low Stock Alerts */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Low Stock Alerts
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Products running low
                  </p>
                </div>

                <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                  <AlertTriangle className="text-orange-500" size={21} />
                </div>
              </div>

              <div className="space-y-6">
                {dashboard.low_stock.map((product) => {
                  const limit = Number(product.low_stock_limit) || 1;
                  const stock = Number(product.stock);

                  const width = Math.min(
                    100,
                    Math.max(0, (stock / limit) * 100)
                  );

                  return (
                    <div key={product.id}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-semibold text-slate-700">
                          {product.name}
                        </span>

                        <span className="text-xs font-bold text-red-500">
                          {stock} left
                        </span>
                      </div>

                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-orange-400 to-red-500 h-2 rounded-full"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  );
                })}

                {dashboard.low_stock.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-6">
                    All products have sufficient stock.
                  </p>
                )}
              </div>

              <button
                onClick={() => navigate("/products")}
                className="w-full mt-7 py-3 border border-blue-200 text-blue-600 rounded-xl text-sm font-semibold hover:bg-blue-50 transition-all"
              >
                View All Products
              </button>
            </div>

          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
