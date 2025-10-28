import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import MapComponent from "@/components/map";
import { StudentLocationShare } from "@/components/student-location-share";
import { Bell, Bus, Clock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

const DEFAULT_BUS_ID = process.env.NEXT_PUBLIC_DEFAULT_BUS_ID ?? process.env.DEFAULT_BUS_ID ?? "bus_01";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "student") {
    redirect("/dashboard");
  }

  const assignedBusId = user.busId ?? DEFAULT_BUS_ID;

  // Dummy data
  const busInfo = {
    driverName: "Mr. Raj Sharma",
    busNumber: "UK07-D-1234",
    eta: "15 minutes",
  };

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Welcome!</CardTitle>
            <CardDescription>Track your bus in real-time and manage your commute.</CardDescription>
          </CardHeader>
        </Card>
        <Card className="h-[60vh]">
          <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="font-headline">Bus Location</CardTitle>
              <CardDescription>Live map of your assigned bus.</CardDescription>
            </div>
            <StudentLocationShare studentId={user.uid} className="self-start md:self-auto" />
          </CardHeader>
          <CardContent className="h-[calc(60vh-120px)]">
            <MapComponent busId={assignedBusId} studentId={user.uid} />
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Commute Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <Label htmlFor="absence-switch" className="text-base">Mark as Absent Today</Label>
                <p className="text-sm text-muted-foreground">Notify driver to skip your stop.</p>
              </div>
              <Switch id="absence-switch" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Bus Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center">
              <Bus className="h-5 w-5 mr-3 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Driver</p>
                <p className="font-medium">{busInfo.driverName}</p>
              </div>
            </div>
            <div className="flex items-center">
              <Bell className="h-5 w-5 mr-3 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Bus Number</p>
                <p className="font-medium">{busInfo.busNumber}</p>
              </div>
            </div>
            <div className="flex items-center">
              <Clock className="h-5 w-5 mr-3 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Estimated Arrival</p>
                <p className="font-medium">{busInfo.eta}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
