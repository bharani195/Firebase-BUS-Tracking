import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bus, MapPin, Bell, UserCheck } from "lucide-react";
import { Logo } from "@/components/icons";
import placeHolderImage from "@/lib/placeholder-images.json";

export default function Home() {
  const features = [
    {
      icon: <MapPin className="h-8 w-8 text-primary" />,
      title: "Real-time Bus Tracking",
      description: "Students and admins can track bus locations live on the map for accurate arrival times.",
    },
    {
      icon: <UserCheck className="h-8 w-8 text-primary" />,
      title: "Absence Alert System",
      description: "Students can mark their absence, notifying drivers to skip stops and save time.",
    },
    {
      icon: <Bell className="h-8 w-8 text-primary" />,
      title: "Driver Alert System",
      description: "Drivers can send emergency alerts to nearby buses and admins for quick assistance.",
    },
    {
      icon: <Bus className="h-8 w-8 text-primary" />,
      title: "Role-Based Access",
      description: "Separate, secure dashboards for Students, Drivers, and Admins with tailored features.",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="h-8 w-8 text-primary" />
          <span className="text-xl font-bold tracking-tight font-headline">
            BusTrack Pro
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild>
            <Link href="/login">Log In</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Sign Up</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-20 md:py-32">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-12 items-center">
            <div className="flex flex-col gap-6 items-start text-center md:text-left">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tighter font-headline">
                Smart, Safe, and Simple
                <br />
                <span className="text-primary">College Commutes.</span>
              </h1>
              <p className="max-w-xl mx-auto md:mx-0 text-lg text-muted-foreground">
                Welcome to the future of college transportation. Our platform offers real-time tracking, instant alerts, and seamless communication for students, drivers, and administrators.
              </p>
              <div className="flex gap-4 mx-auto md:mx-0">
                <Button size="lg" asChild>
                  <Link href="/register">Get Started</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="#features">Learn More</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <Image
                src="https://picsum.photos/seed/bus-app/1200/800"
                alt="Bus tracking app interface on a tablet"
                width={1200}
                height={800}
                className="rounded-xl shadow-2xl"
                data-ai-hint="app interface"
                priority
              />
            </div>
          </div>
        </section>

        <section id="features" className="py-20 md:py-24 bg-secondary">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold font-headline">
                Everything You Need for a Smarter Ride
              </h2>
              <p className="max-w-2xl mx-auto mt-4 text-muted-foreground">
                Our platform is packed with features designed to enhance safety, efficiency, and peace of mind.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="text-center bg-background/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-shadow duration-300">
                  <CardHeader>
                    <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                      {feature.icon}
                    </div>
                    <CardTitle className="mt-4 font-headline">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-background border-t">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} BusTrack Pro. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
