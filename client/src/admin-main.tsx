import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import AdminApp from "@/admin/AdminApp";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <>
    <Toaster position="top-right" richColors />
    <AdminApp />
  </>,
);
