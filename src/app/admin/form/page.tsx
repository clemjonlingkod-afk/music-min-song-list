import { Suspense } from "react";
import { AdminScreen } from "@/components/AdminScreen";

export default function AdminFormPage() {
  return (
    <Suspense fallback={<div className="admin-loading">Loading admin…</div>}>
      <AdminScreen view="form" />
    </Suspense>
  );
}
