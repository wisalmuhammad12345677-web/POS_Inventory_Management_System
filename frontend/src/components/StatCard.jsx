


function StatCard({
  title,
  value,
  icon: Icon,
  color = "blue",
  change,
  positive = true,
}) {
  const colors = {
    blue: "from-blue-500 to-indigo-600",
    green: "from-emerald-500 to-green-600",
    purple: "from-purple-500 to-indigo-600",
    orange: "from-orange-400 to-red-500",
  };

  return (
    <div className="group relative overflow-hidden bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-in">

      {/* Background Decoration */}
      <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-slate-50 group-hover:scale-150 transition-transform duration-500" />

      <div className="relative flex items-start justify-between">

        {/* Text */}
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="text-2xl font-extrabold text-slate-800 mt-3 tracking-tight">
            {value}
          </h3>

          {change && (
            <div className={`flex items-center gap-1 mt-3 text-xs font-semibold ${
              positive ? "text-emerald-600" : "text-red-500"
            }`}>
              

              <span>{change}</span>
              <span className="text-slate-400 font-normal">
                
              </span>
            </div>
          )}
        </div>

        {/* Icon */}
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${
          colors[color] || colors.blue
        } flex items-center justify-center shadow-lg group-hover:rotate-6 group-hover:scale-110 transition-all duration-300`}>
          {Icon && <Icon size={23} className="text-white" />}
        </div>

      </div>
    </div>
  );
}

export default StatCard;
