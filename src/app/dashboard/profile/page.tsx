import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };
  
  const avatarUrl = user.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`;

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-2xl">My Profile</CardTitle>
                <CardDescription>View and manage your personal information.</CardDescription>
            </CardHeader>
        </Card>
        <Card>
            <CardHeader className="flex flex-col md:flex-row items-start md:items-center gap-6">
                <div className="relative">
                    <Image
                        alt="Profile picture"
                        className="rounded-full object-cover"
                        height={96}
                        src={avatarUrl}
                        style={{
                            aspectRatio: "96/96",
                            objectFit: "cover",
                        }}
                        width={96}
                    />
                     <Button size="icon" className="absolute bottom-0 right-0 rounded-full">
                        <PencilIcon className="h-4 w-4" />
                        <span className="sr-only">Edit profile picture</span>
                    </Button>
                </div>
                <div className="grid gap-1">
                    <div className="text-2xl font-bold font-headline flex items-center gap-2">
                        {user.name}
                        <Badge variant="outline" className="capitalize text-sm">{user.role}</Badge>
                    </div>
                    <p className="text-muted-foreground">{user.email}</p>
                </div>
            </CardHeader>
            <CardContent>
                <form className="grid gap-4 md:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input id="name" defaultValue={user.name} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" defaultValue={user.email || ""} disabled />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="current-password">Current Password</Label>
                        <Input id="current-password" type="password" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input id="new-password" type="password" />
                    </div>
                </form>
            </CardContent>
            <CardFooter className="border-t px-6 py-4">
                <Button>Save Changes</Button>
            </CardFooter>
        </Card>
    </div>
  );
}

function PencilIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </svg>
  );
}
