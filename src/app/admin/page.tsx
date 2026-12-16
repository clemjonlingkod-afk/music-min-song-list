import { Suspense } from "react";
import { AdminScreen } from "@/components/AdminScreen";

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="admin-loading">Loading admin…</div>}>
      <AdminScreen view="list" />
    </Suspense>
  );
}
