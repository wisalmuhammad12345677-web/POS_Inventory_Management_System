
import {
  Menu,

  CalendarDays,

  LogOut,
  ChevronDown,
  Store,
} from "lucide-react";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

function Navbar({ onMenu }) {
  const [profileOpen, setProfileOpen] = useState(false);

  const { admin, store, logout } = useAuth();
  const navigate = useNavigate();

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully!");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error("Logout failed. Please try again.");
    }
  };

  const adminName = admin?.name || "Admin";
  const initial = adminName.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 min-h-20 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">

      <button type="button" aria-label="Open navigation" onClick={onMenu} className="md:hidden p-2 rounded-lg bg-slate-100"><Menu size={22} /></button>
      {/* Welcome Section */}
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-800">
          Welcome back, {adminName}!
        </h2>

        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Here's what's happening with your store today.
        </p>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-4">

        <button type="button" onClick={() => navigate("/products")} className="hidden sm:block px-3 py-2 rounded-lg bg-slate-100 text-sm font-semibold text-slate-700">Browse products</button>

        {/* Date */}
        <div className="hidden lg:flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <CalendarDays size={17} className="text-blue-600" />
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Today
            </p>
            <p className="text-xs font-semibold text-slate-700">
              {today}
            </p>
          </div>
        </div>

        <button type="button" onClick={() => navigate("/inventory")} className="px-3 py-2 rounded-lg text-sm font-semibold text-blue-700 bg-blue-50">Stock</button>

        <div className="hidden sm:block h-9 w-px bg-slate-200" />

        {/* Admin Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 sm:gap-3 p-1.5 pr-2 rounded-xl hover:bg-slate-50 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold shadow-md">
              {initial}
            </div>

            <div className="hidden sm:block text-left">
              <p className="text-sm font-bold text-slate-800">
                {adminName}
              </p>
              <p className="text-xs text-slate-500">
                {store?.name || "My Store"}
              </p>
            </div>

            <ChevronDown size={16} className="hidden sm:block text-slate-400" />
          </button>

          {/* Profile Dropdown */}
          {profileOpen && (
            <div className="absolute right-0 top-full mt-3 w-64 bg-white rounded-xl border border-slate-200 shadow-xl p-3 z-50">

              <div className="px-3 py-3 border-b border-slate-100 mb-2">
                <p className="text-sm font-bold text-slate-800">
                  {adminName}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {admin?.email}
                </p>

                <div className="flex items-center gap-2 mt-3 text-xs text-blue-600">
                  <Store size={14} />
                  {store?.name || "My Store"}
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={17} />
                Logout
              </button>

            </div>
          )}
        </div>

      </div>
    </header>
  );
}

export default Navbar;
