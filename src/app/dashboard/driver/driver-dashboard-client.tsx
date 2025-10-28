"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Bell, SkipForward, Siren } from "lucide-react";
import MapComponent from "@/components/map";
import { DriverLocationShare } from "@/components/driver-location-share";

const studentStops = [
  { name: "Ananya Sharma", stop: "Greenwood Society", isAbsent: false },
  { name: "Rohan Verma", stop: "Oakridge Apartments", isAbsent: true },
  { name: "Priya Singh", stop: "Maple Street Corner", isAbsent: false },
];

const alerts = [
  { from: "Bus 04", message: "Heavy traffic on university road. Expect delays." },
  { from: "Admin", message: "Route B7 is temporarily diverted via park street." },
];

type DriverDashboardClientProps = {
  driverName: string;
  busId: string;
};

export function DriverDashboardClient({ driverName, busId }: DriverDashboardClientProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Driver Control Panel</CardTitle>
            <CardDescription>
              Manage your route, view student pickups, and keep everyone updated, {driverName}.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card className="h-[60vh]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-headline">My Route</CardTitle>
              <CardDescription>Live view of your bus location and upcoming stops.</CardDescription>
            </div>
            <DriverLocationShare busId={busId} />
          </CardHeader>
          <CardContent className="h-[calc(60vh-120px)]">
            <MapComponent busId={busId} />
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline flex items-center gap-2">
              <Users className="h-5 w-5" /> Upcoming Stops
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {studentStops.map((student) => (
              <div
                key={student.name}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  student.isAbsent ? "bg-yellow-100 dark:bg-yellow-900/50" : "bg-secondary"
                }`}
              >
                <div>
                  <p className="font-semibold">{student.name}</p>
                  <p className="text-sm text-muted-foreground">{student.stop}</p>
                </div>
                {student.isAbsent && (
                  <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 font-semibold">
                    <SkipForward className="h-5 w-5" />
                    <span>Skip Stop</span>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline flex items-center gap-2">
              <Bell className="h-5 w-5" /> Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert.from} className="text-sm border-l-4 border-primary pl-3">
                <p className="font-bold">{alert.from}:</p>
                <p className="text-muted-foreground">{alert.message}</p>
              </div>
            ))}
            <Button variant="destructive" className="w-full">
              <Siren className="mr-2 h-4 w-4" /> Send Emergency Alert
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
