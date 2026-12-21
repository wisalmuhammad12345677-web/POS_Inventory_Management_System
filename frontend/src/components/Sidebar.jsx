
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Tags,
  Warehouse,
  Truck,
  Users,
  UserRound,
  ChartNoAxesColumn,
  Settings,
  Boxes,
  Receipt,
  ChevronRight,
  Store,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Sales", path: "/sales", icon: ShoppingCart },
  { name: "POS Checkout", path: "/pos", icon: Receipt },
  { name: "Purchases", path: "/purchases", icon: Boxes },
  { name: "Products", path: "/products", icon: Package },
  { name: "Categories", path: "/categories", icon: Tags },
  { name: "Inventory", path: "/inventory", icon: Warehouse },
  { name: "Suppliers", path: "/suppliers", icon: Truck },
  { name: "Customers", path: "/customers", icon: Users },
  { name: "Employees", path: "/employees", icon: UserRound },
  { name: "Reports", path: "/reports", icon: ChartNoAxesColumn },
  { name: "Settings", path: "/settings", icon: Settings },
];

function Sidebar({ open, onNavigate }) {
  return (
    <aside className={`app-sidebar w-64 shrink-0 flex flex-col text-white border-r border-slate-800/80 ${open ? "is-open" : ""}`}>

      {/* Brand */}
      <div className="h-20 flex items-center gap-3 px-5 border-b border-white/10">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
          <Store size={23} className="text-white" />
        </div>

        <div>
          <h1 className="text-lg font-extrabold tracking-wide">
            CHAMPREP
          </h1>
          <p className="text-[11px] text-slate-400 tracking-widest uppercase">
            POS Management
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6 overflow-y-auto">

        <p className="px-4 mb-4 text-[10px] font-bold tracking-[2px] text-slate-500 uppercase">
          Main Menu
        </p>

        <div className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onNavigate}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ease-out ${
                    isActive
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20"
                      : "text-slate-400 hover:bg-white/[0.07] hover:text-white hover:translate-x-1"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={19}
                      strokeWidth={isActive ? 2.5 : 2}
                      className={`shrink-0 transition-all duration-300 ${
                        isActive
                          ? "text-white"
                          : "text-slate-500 group-hover:text-blue-400 group-hover:scale-110"
                      }`}
                    />

                    <span className="flex-1 text-[13px] font-semibold">
                      {item.name}
                    </span>

                    {isActive && (
                      <ChevronRight
                        size={16}
                        className="text-white/80 animate-pulse"
                      />
                    )}

                    {!isActive && (
                      <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-blue-500 scale-y-0 group-hover:scale-y-100 transition-transform duration-300" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Bottom Information */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.06]">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg">
            A
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">
              Admin User
            </h3>
            <p className="text-xs text-slate-500">
              Administrator
            </p>
          </div>

          <span className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_8px_#4ade80]" />
        </div>

        <p className="text-center text-[10px] text-slate-600 mt-4">
          CHAMPREP • Retail workspace
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
