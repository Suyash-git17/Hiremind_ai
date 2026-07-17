import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Upload,
  Search,
  FileText,
  Briefcase,
} from "lucide-react";

const links = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Upload",
    path: "/upload",
    icon: Upload,
  },
  {
    name: "Search",
    path: "/search",
    icon: Search,
  },
  {
    name: "Upload JD",
    path: "/match-jd",
    icon: Briefcase,
  },
  {
    name: "Resumes",
    path: "/dashboard",
    icon: FileText,
  },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 bg-slate-900 text-white min-h-screen">
      <div className="p-6">
        <h1 className="text-2xl font-bold">
          HireMind AI
        </h1>
      </div>

      <nav className="flex flex-col gap-2 px-4">
        {links.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 rounded-lg px-4 py-3 transition ${
                location.pathname === item.path
                  ? "bg-indigo-600"
                  : "hover:bg-slate-800"
              }`}
            >
              <Icon size={20} />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}