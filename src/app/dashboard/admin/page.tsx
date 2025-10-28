import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bus, Users, ShieldAlert } from "lucide-react";
import MapComponent from "@/components/map";

export default function AdminDashboardPage() {
  // In a real app, you would fetch these stats from your database
  const stats = [
    { title: "Active Buses", value: "8", icon: <Bus className="h-6 w-6 text-muted-foreground" /> },
    { title: "Total Students", value: "1,204", icon: <Users className="h-6 w-6 text-muted-foreground" /> },
    { title: "Active Alerts", value: "1", icon: <ShieldAlert className="h-6 w-6 text-muted-foreground" /> },
  ];

  return (
    <div className="space-y-6">
       <Card>
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Admin Dashboard</CardTitle>
          <CardDescription>System overview and live bus tracking.</CardDescription>
        </CardHeader>
      </Card>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {/* You can add change percentages here */}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="h-[60vh]">
        <CardHeader>
          <CardTitle className="font-headline">Live Bus Map</CardTitle>
          <CardDescription>Real-time location of all active buses.</CardDescription>
        </CardHeader>
        <CardContent>
           <MapComponent isAdminView={true} />
        </CardContent>
      </Card>
    </div>
  );
}
