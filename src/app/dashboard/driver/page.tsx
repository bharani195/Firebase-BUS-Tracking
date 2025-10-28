import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { DriverDashboardClient } from "./driver-dashboard-client";

const DEFAULT_BUS_ID = process.env.NEXT_PUBLIC_DEFAULT_BUS_ID ?? process.env.DEFAULT_BUS_ID ?? "bus_01";

export default async function DriverDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "driver") {
    redirect("/dashboard");
  }

  const assignedBusId = user.busId?.trim() && user.busId.trim().length > 0 ? user.busId.trim() : DEFAULT_BUS_ID;

  return <DriverDashboardClient driverName={user.name} busId={assignedBusId} />;
}
