'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Truck, Wallet, Navigation, CheckCircle2, Power, MapPin, Package, Clock, Volume2, ExternalLink } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSession } from 'next-auth/react';
import {
  getAvailableDeliveriesStats,
  getCompletedDeliveriesStats,
  getDriverStatus,
  toggleDriverStatus,
  getDriverMonthlyEarnings,
  getActiveDeliveriesStats,
  getDriverOrders
} from '@/lib/actions/driver-actions';
import { format } from 'date-fns';
import { socket } from '@/lib/socket';

export default function DriverDashboardPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { toast } = useToast();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- STATE ---
  const [stats, setStats] = useState({
    available: { count: 0, totalEarnings: 0 },
    active: { count: 0, totalEarnings: 0 },
    completed: { count: 0, totalEarnings: 0 },
  });
  const [isOnline, setIsOnline] = useState(false);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [monthlyEarnings, setMonthlyEarnings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Initialize Sound
  useEffect(() => {
    audioRef.current = new Audio('/sounds/notification.mp3');
  }, []);

  const playSound = () => audioRef.current?.play().catch(() => { });

  // --- DATA FETCHING ---
  const fetchDashboardData = useCallback(async () => {
    if (!session?.user) return;
    try {
      const [avail, activeStat, completed, orders] = await Promise.all([
        getAvailableDeliveriesStats(),
        getActiveDeliveriesStats(),
        getCompletedDeliveriesStats(),
        getDriverOrders()
      ]);

      setStats({
        available: avail || { count: 0, totalEarnings: 0 },
        active: activeStat || { count: 0, totalEarnings: 0 },
        completed: completed || { count: 0, totalEarnings: 0 }
      });

      // Filter for orders currently being handled by THIS driver
      const myActiveList = orders.filter((o: any) =>
        ['out-for-delivery', 'on-route', 'arrived'].includes(o.status)
      );
      setActiveOrders(myActiveList);

      const driver = await getDriverStatus();
      if (driver) setIsOnline(driver.availabilityStatus === 'online');
    } catch (error) {
      console.error("Sync Error:", error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  // --- SOCKETS & GPS ---
  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      if (!socket.connected) socket.connect();
      socket.emit('join-driver-room', session.user.id);

      socket.on('new-order-available', (data) => {
        playSound();
        toast({ title: "New Delivery! 🔔", description: `Potential: R${data?.deliveryFee || '0.00'}` });
        fetchDashboardData();
      });

      socket.on('order-status-updated', () => fetchDashboardData());

      return () => {
        socket.off('new-order-available');
        socket.off('order-status-updated');
      };
    }
  }, [status, session, fetchDashboardData, toast]);

  // GPS Broadcaster for On-Route Orders
  useEffect(() => {
    const onRouteOrder = activeOrders.find(o => o.status === 'on-route');
    let watchId: number;

    if (onRouteOrder && "geolocation" in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          socket.emit('driver-location-update', {
            orderId: onRouteOrder.id,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
        },
        null,
        { enableHighAccuracy: true }
      );
    }
    return () => { if (watchId) navigator.geolocation.clearWatch(watchId); };
  }, [activeOrders]);

  useEffect(() => {
    if (status === 'authenticated') fetchDashboardData();
  }, [status, fetchDashboardData]);

  if (loading) return <div className="p-10"><Skeleton className="h-40 w-full" /></div>;

  // Filter specific lists for the Tabs
  const onRouteList = activeOrders.filter(o => o.status === 'on-route' || o.status === 'arrived');

  return (
    <div className="max-w-7xl mx-auto space-y-10 py-6 px-4 md:px-6 mb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight">Driver Hub</h1>
          <p className="text-muted-foreground">Manage your trips and earnings.</p>
        </div>
        <div className="flex items-center gap-4">
          <DriverStatusToggle isOnline={isOnline} onToggle={(val: boolean) => {
            setIsOnline(val);
            toggleDriverStatus(val ? 'online' : 'offline');
            socket.emit('update-driver-availability', { status: val ? 'online' : 'offline' });
          }} />
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-8">
        <TabsList className="bg-muted/50 p-1 rounded-xl w-full md:w-auto overflow-x-auto">
          <TabsTrigger value="overview" className="px-6">Overview</TabsTrigger>
          <TabsTrigger value="on-route" className="px-6 flex gap-2">
            On-Route
            {onRouteList.length > 0 && (
              <span className="bg-blue-600 text-white text-[10px] px-1.5 rounded-full animate-pulse">
                {onRouteList.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="history" className="px-6">History</TabsTrigger>
        </TabsList>

        {/* --- OVERVIEW TAB --- */}
        <TabsContent value="overview" className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Available" count={stats.available.count} sub="Orders near you" icon={<Truck />} />
            <StatCard title="Active" count={stats.active.count} sub="Currently handling" icon={<Navigation />} color="text-blue-600" />
            <StatCard title="Potential" count={`R${(stats.available.totalEarnings || 0).toFixed(2)}`} sub="Unclaimed" icon={<Wallet />} />
            <StatCard title="Earned" count={`R${(stats.completed.totalEarnings || 0).toFixed(2)}`} sub="Completed" icon={<CheckCircle2 />} color="text-green-600" />
          </div>

          {/* Quick access to active orders if any */}
          {activeOrders.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg">Your Current Task</h3>
              {activeOrders.slice(0, 1).map(order => (
                <ActiveOrderCard key={order.id} order={order} router={router} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* --- ON-ROUTE TAB --- */}
        <TabsContent value="on-route" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black italic">ACTIVE TRIPS</h2>
            {onRouteList.length > 0 && (
              <Badge className="bg-green-500/10 text-green-600 border-none animate-pulse">
                Live GPS Sharing Active
              </Badge>
            )}
          </div>

          {onRouteList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {onRouteList.map(order => (
                <ActiveOrderCard key={order.id} order={order} router={router} isTrackingPage />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 border-2 border-dashed rounded-3xl bg-muted/10">
              <Navigation className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
              <p className="font-bold text-muted-foreground">No orders are currently on-route.</p>
              <Button variant="link" onClick={() => router.push('/driver/dashboard/deliveries')}>
                Find an order to start →
              </Button>
            </div>
          )}
        </TabsContent>

        {/* --- HISTORY TAB --- */}
        <TabsContent value="history">
          {/* ... Keep your existing history code here ... */}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// --- HELPER COMPONENTS ---

function StatCard({ title, count, sub, icon, color }: any) {
  return (
    <Card className="rounded-2xl border-none shadow-sm p-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-bold text-muted-foreground uppercase">{title}</CardTitle>
        <div className="bg-muted p-2 rounded-lg">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className={cn("text-3xl font-black", color)}>{count}</div>
        <p className="text-[10px] text-muted-foreground mt-1 font-medium">{sub}</p>
      </CardContent>
    </Card>
  );
}

function ActiveOrderCard({ order, router, isTrackingPage }: any) {
  const openMaps = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(order.address)}`;
    window.open(url, '_blank');
  };

  return (
    <Card className="rounded-2xl border-l-4 border-l-blue-500 shadow-md">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <Badge className="mb-2 bg-blue-100 text-blue-700">{order.status}</Badge>
            <h3 className="text-xl font-black">#{order.id.substring(0, 8)}</h3>
          </div>
          <div className="text-right">
            <p className="text-lg font-black text-green-600">R{order.deliveryFee.toFixed(2)}</p>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-start gap-2 text-sm">
            <MapPin className="h-4 w-4 mt-1 text-slate-400" />
            <span className="font-medium">{order.address}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Package className="h-4 w-4" /> {order.items?.length || 0} Items
          </div>
        </div>

        <div className="flex gap-2">
          <Button onClick={() => router.push('/driver/dashboard/deliveries')} className="flex-1 rounded-xl font-bold">
            Update Status
          </Button>
          <Button variant="outline" onClick={openMaps} className="rounded-xl">
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DriverStatusToggle({ isOnline, onToggle }: any) {
  return (
    <div className="flex items-center gap-3 bg-white border rounded-full px-4 py-2 shadow-sm">
      <div className={cn("w-2 h-2 rounded-full", isOnline ? "bg-green-500 animate-pulse" : "bg-red-500")} />
      <span className="text-xs font-black uppercase tracking-tight">{isOnline ? "Online" : "Offline"}</span>
      <Switch checked={isOnline} onCheckedChange={onToggle} />
    </div>
  );
}