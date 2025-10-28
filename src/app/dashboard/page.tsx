import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (user) {
    if (user.role === 'admin') {
      redirect('/dashboard/admin');
    } else if (user.role === 'driver') {
      redirect('/dashboard/driver');
    } else {
      redirect('/dashboard/student');
    }
  }

  // Fallback in case user is not found, though middleware should prevent this.
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex items-center justify-center h-[80vh]">
        <Card className="p-8">
            <CardHeader>
                <CardTitle>Loading Dashboard</CardTitle>
                <CardDescription>Please wait while we redirect you...</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </CardContent>
        </Card>
    </div>
  );
}
