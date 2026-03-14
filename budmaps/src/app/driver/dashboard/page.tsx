'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Truck, Wallet, Navigation, CheckCircle2, Power, MapPin, Package, Clock } from 'lucide-react';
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
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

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

      const activeList = orders.filter((o: any) =>
        ['out-for-delivery', 'on-route', 'arrived'].includes(o.status)
      );
      setActiveOrders(activeList);

      const driver = await getDriverStatus();
      if (driver) setIsOnline(driver.availabilityStatus === 'online');

    } catch (error) {
      console.error("Dashboard Sync Error:", error);
    } finally {
      setLoading(false);
    }
  }, [session]);

  const fetchHistory = useCallback(async () => {
    if (!session?.user) return;
    setIsHistoryLoading(true);
    try {
      const data = await getDriverMonthlyEarnings();
      setMonthlyEarnings(data);
    } catch (error) {
      console.error("Error fetching earnings history:", error);
    } finally {
      setIsHistoryLoading(false);
    }
  }, [session]);

  // --- SOCKET & LIFECYCLE ---
  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      socket.connect();
      socket.emit('join-driver-room', session.user.id);

      // Listen for events from the server
      socket.on('new-order-available', (data) => {
        toast({
          title: "New Delivery Available!",
          description: `Payout: R${data?.deliveryFee || '0.00'}. Check 'Available Deliveries'.`,
        });
        fetchDashboardData();
      });

      socket.on('order-status-updated', () => {
        fetchDashboardData();
      });

      return () => {
        socket.off('new-order-available');
        socket.off('order-status-updated');
        socket.disconnect();
      };
    }
  }, [status, session, fetchDashboardData, toast]);

  useEffect(() => {
    if (status === 'authenticated') fetchDashboardData();
  }, [status, fetchDashboardData]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [status, router]);

  // --- HANDLERS ---
  const handleStatusChange = async (online: boolean) => {
    const newStatus = online ? 'online' : 'offline';
    try {
      setIsOnline(online);
      const result = await toggleDriverStatus(newStatus);
      if (result.error) throw new Error(result.error);

      socket.emit('update-driver-availability', { status: newStatus });

      toast({
        title: online ? 'You are now Online' : 'You are now Offline',
        description: online ? 'Ready for new requests!' : 'Status updated to offline.',
      });
    } catch (error: any) {
      setIsOnline(!online);
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  if (loading || status === 'loading') {
    return (
      <div className="max-w-7xl mx-auto space-y-10 py-6 px-4">
        <Skeleton className="h-20 w-1/2" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 py-6 px-4 md:px-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-2">Driver Dashboard</h1>
          <p className="text-muted-foreground text-lg">Your delivery hub and earnings overview.</p>
        </div>
        <DriverStatusToggle isOnline={isOnline} onToggle={handleStatusChange} />
      </div>

      <Tabs defaultValue="overview" className="space-y-8" onValueChange={(v) => v === 'history' && fetchHistory()}>
        <TabsList className="bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="overview" className="rounded-lg px-6">Overview</TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg px-6">Earnings History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-10">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Available"
              count={stats.available.count}
              sub="Orders ready for pickup"
              icon={<Truck className="h-5 w-5" />}
            />
            <StatCard
              title="Active"
              count={stats.active.count}
              sub="Orders on route"
              icon={<Navigation className="h-5 w-5" />}
              color="text-blue-600"
            />
            <StatCard
              title="Potential"
              count={`R${(stats.available.totalEarnings || 0).toFixed(2)}`}
              sub="From available orders"
              icon={<Wallet className="h-5 w-5" />}
            />
            <StatCard
              title="Completed"
              count={`R${(stats.completed.totalEarnings || 0).toFixed(2)}`}
              sub="Total earnings"
              icon={<CheckCircle2 className="h-5 w-5" />}
              color="text-green-600"
            />
          </div>

          {/* Active Orders List */}
          {activeOrders.length > 0 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Truck className="h-6 w-6 text-blue-600" />
                Current Active Deliveries
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeOrders.map((order) => (
                  <ActiveOrderCard key={order.id} order={order} router={router} />
                ))}
              </div>
            </div>
          )}

          {/* Requirements/Steps UI */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Navigation className="h-6 w-6 text-primary" />
                Getting Started
              </h2>
              <div className="grid gap-4">
                {[
                  { title: "Go Online", desc: "Toggle status to start appearing for requests.", icon: Power },
                  { title: "Pick up & Deliver", desc: "Head to the dispensary and then to the customer.", icon: MapPin }
                ].map((step, i) => (
                  <div key={i} className="flex gap-5 bg-card border p-6 rounded-2xl shadow-sm">
                    <div className="w-12 h-12 rounded-xl bg-primary/5 text-primary flex items-center justify-center">
                      <step.icon className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-bold text-lg">{step.title}</p>
                      <p className="text-muted-foreground">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <CheckCircle2 className="h-6 w-6 text-primary" />
                Requirements
              </h2>
              <div className="bg-card border p-8 rounded-2xl space-y-4 shadow-sm">
                <p className="flex items-center gap-2"><span className="w-2 h-2 bg-primary rounded-full" /> Verify customer ID on arrival.</p>
                <p className="flex items-center gap-2"><span className="w-2 h-2 bg-primary rounded-full" /> Check items at the dispensary.</p>
                <Button variant="link" className="p-0 font-bold">Contact Support</Button>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-8">
          {isHistoryLoading ? (
            <Skeleton className="h-40 w-full rounded-2xl" />
          ) : monthlyEarnings.length > 0 ? (
            <div className="space-y-10">
              {monthlyEarnings.map((monthData) => (
                <div key={monthData.month} className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-4">
                    <h3 className="text-2xl font-black">{monthData.monthName} {monthData.year}</h3>
                    <p className="text-2xl font-black text-green-600">R{monthData.totalEarnings.toFixed(2)}</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {monthData.orders.map((order: any) => (
                      <Card key={order.id} className="p-4 flex justify-between items-center">
                        <div>
                          <p className="font-bold">Order #{order.id.substring(0, 8)}</p>
                          <p className="text-xs text-muted-foreground">{format(new Date(order.completedAt), 'PP')}</p>
                        </div>
                        <Badge variant="outline" className="text-green-700">+R{order.deliveryFee.toFixed(2)}</Badge>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center p-20 bg-muted/30 rounded-3xl border-2 border-dashed">
              <p className="text-xl font-bold text-muted-foreground">No earnings history found.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// --- HELPER COMPONENTS ---

function StatCard({ title, count, sub, icon, color }: any) {
  return (
    <Card className="rounded-2xl border-none shadow-sm bg-white p-2">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{title}</CardTitle>
        <div className="bg-slate-100 p-2 rounded-lg text-slate-600">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className={cn("text-4xl font-black tracking-tighter", color)}>{count}</div>
        <p className="text-xs text-muted-foreground mt-1 font-medium">{sub}</p>
      </CardContent>
    </Card>
  );
}

function ActiveOrderCard({ order, router }: any) {
  return (
    <Card className="rounded-2xl border-none shadow-md bg-white overflow-hidden border-l-4 border-l-blue-500 p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <Badge className="bg-blue-100 text-blue-700 mb-2 uppercase text-[10px]">{order.status}</Badge>
          <h3 className="text-xl font-black">#{order.id.substring(0, 8)}</h3>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-muted-foreground font-bold uppercase">Payout</p>
          <p className="text-lg font-black text-green-600">R{order.deliveryFee.toFixed(2)}</p>
        </div>
      </div>
      <div className="space-y-2 mb-6 text-sm">
        <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-400" /> {order.address}</div>
        <div className="flex items-center gap-2 text-muted-foreground"><Package className="h-4 w-4" /> {order.items?.length || 0} Items</div>
      </div>
      <Button onClick={() => router.push('/driver/dashboard/deliveries')} className="w-full rounded-xl font-bold">
        Update Status
      </Button>
    </Card>
  );
}

function DriverStatusToggle({ isOnline, onToggle }: any) {
  return (
    <div className="flex items-center gap-3 bg-white border rounded-full px-4 py-2 shadow-sm">
      <div className={cn("w-2 h-2 rounded-full", isOnline ? "bg-green-500 animate-pulse" : "bg-red-500")} />
      <span className="text-xs font-black uppercase">{isOnline ? "Online" : "Offline"}</span>
      <Switch checked={isOnline} onCheckedChange={onToggle} />
    </div>
  );
}