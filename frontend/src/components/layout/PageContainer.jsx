import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function PageContainer({
  children,
}) {
  return (
    <div className="flex">
      <Sidebar />

      <div className="flex-1 bg-slate-100 min-h-screen">
        <Topbar />

        <main className="p-8">
          {children}
        </main>
      </div>
    </div>
  );
}