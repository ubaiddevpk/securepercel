"use client"

import { useMemo, useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  ShieldAlert, 
  Store, 
  TrendingUp, 
  Plus, 
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  Truck
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Parcel, Expense, ExpenseCategory } from '@/lib/types';
import { ResponsiveContainer, XAxis, YAxis, Tooltip, AreaChart, Area } from "recharts";
import Link from 'next/link';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function AdminDashboardContent() {
  const { profile } = useAuth();
  const { parcels, expenses, remittances, addExpense } = useData();
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  
  const [expenseData, setExpenseData] = useState({
    description: '',
    amount: '',
    category: 'AUTRE' as ExpenseCategory
  });

  const currentUser = profile!;
  
  const activeParcels = parcels.filter(p => p.status !== 'ANNULE');
  const totalRevenue = activeParcels.reduce((acc, p) => acc + p.price, 0);
  const totalCommissions = activeParcels.reduce((acc, p) => acc + (p.agentCommission || 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
  
  const netProfit = totalRevenue - totalCommissions - totalExpenses;

  const pendingValidationsCount = remittances.filter(r => r.status === 'PENDING').length;

  const moneyAtAgents = activeParcels
    .filter(p => p.status === 'EN_ATTENTE' && p.direction === 'SORTANT')
    .reduce((acc, p) => acc + (p.price - (p.agentCommission || 0)), 0);

  const moneyAtLivreurs = activeParcels
    .filter(p => p.status === 'RECUPERE' || p.status === 'EN_TRANSIT')
    .reduce((acc, p) => acc + (p.price - (p.agentCommission || 0)), 0);

  const trendData = [
    { date: '01/03', revenue: 400, profit: 120 },
    { date: '02/03', revenue: 600, profit: 250 },
    { date: '03/03', revenue: 500, profit: 180 },
    { date: '04/03', revenue: 800, profit: 340 },
    { date: '05/03', revenue: 750, profit: 300 },
    { date: '06/03', revenue: 900, profit: 450 },
    { date: '07/03', revenue: totalRevenue, profit: netProfit },
  ];

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addExpense({
        category: expenseData.category,
        description: expenseData.description,
        amount: parseFloat(expenseData.amount),
      });
      setIsExpenseDialogOpen(false);
      setExpenseData({ description: '', amount: '', category: 'AUTRE' });
      toast({ title: "Dépense enregistrée" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  const statsByAgent = useMemo(() => {
    return activeParcels.reduce((acc, p) => {
      if (!acc[p.agentId]) {
        acc[p.agentId] = { agentName: p.agentName, parcelCount: 0, pendingNet: 0 };
      }
      acc[p.agentId].parcelCount++;
      if (p.status === 'EN_ATTENTE' && p.direction === 'SORTANT') {
        acc[p.agentId].pendingNet += (p.price - (p.agentCommission || 0));
      }
      return acc;
    }, {} as Record<string, { agentName: string, parcelCount: number, pendingNet: number }>);
  }, [activeParcels]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="ADMIN" userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start mb-8 gap-6">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">Tour de Contrôle</h1>
            <p className="text-muted-foreground font-black uppercase text-[9px] tracking-[0.2em] mt-2">Logistique & Pilotage financier</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {pendingValidationsCount > 0 && (
              <Link href="/dashboard/admin/scan" className="w-full sm:w-auto">
                <Button variant="outline" className="w-full h-12 px-6 gap-3 rounded-xl border-2 border-orange-200 bg-orange-50 text-orange-700 font-black uppercase text-[10px] animate-pulse">
                  <ShieldCheck className="w-4 h-4" /> {pendingValidationsCount} Validation Center
                </Button>
              </Link>
            )}
            <Badge className="h-12 px-6 text-sm rounded-xl gap-3 shadow-xl bg-white text-primary border-2">
              <TrendingUp className="w-4 h-4" /> {netProfit.toFixed(2)} €
            </Badge>
          </div>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <ScrollArea className="w-full whitespace-nowrap bg-muted/30 p-1 rounded-xl">
            <TabsList className="bg-transparent border-none p-0 inline-flex">
              <TabsTrigger value="overview" className="px-6 font-black uppercase text-[10px]">Supervision</TabsTrigger>
              <TabsTrigger value="stores" className="px-6 font-black uppercase text-[10px]">Magasins</TabsTrigger>
              <TabsTrigger value="finances" className="px-6 font-black uppercase text-[10px]">Finances</TabsTrigger>
            </TabsList>
            <ScrollBar orientation="horizontal" className="hidden" />
          </ScrollArea>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="rounded-2xl border-t-4 border-t-blue-500"><CardContent className="p-6"><div className="text-xs font-black text-muted-foreground uppercase mb-1">Ventes</div><div className="text-2xl font-black">{totalRevenue.toFixed(2)}€</div></CardContent></Card>
              <Card className="rounded-2xl border-t-4 border-t-orange-500"><CardContent className="p-6"><div className="text-xs font-black text-muted-foreground uppercase mb-1">Caisse Mag</div><div className="text-2xl font-black text-orange-600">{moneyAtAgents.toFixed(2)}€</div></CardContent></Card>
              <Card className="rounded-2xl border-t-4 border-t-indigo-600"><CardContent className="p-6"><div className="text-xs font-black text-muted-foreground uppercase mb-1">En Transit</div><div className="text-2xl font-black text-indigo-600">{moneyAtLivreurs.toFixed(2)}€</div></CardContent></Card>
              <Card className="rounded-2xl border-t-4 border-t-green-600"><CardContent className="p-6"><div className="text-xs font-black text-muted-foreground uppercase mb-1">Profit Net</div><div className="text-2xl font-black text-green-600">{netProfit.toFixed(2)}€</div></CardContent></Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 rounded-2xl shadow-xl overflow-hidden">
                <CardHeader className="border-b bg-muted/10"><CardTitle className="text-xl font-black">Flux d'Activité (7j)</CardTitle></CardHeader>
                <CardContent className="h-[300px] p-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <XAxis dataKey="date" fontSize={10} hide />
                      <Tooltip />
                      <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.1} strokeWidth={4} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-destructive shadow-xl rounded-2xl">
                <CardHeader className="p-6"><CardTitle className="text-xs font-black uppercase flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-destructive" /> Risques</CardTitle></CardHeader>
                <CardContent className="px-6 pb-6 space-y-4">
                  {moneyAtAgents > 500 && (
                    <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-orange-600" />
                      <div className="text-[10px] font-black text-orange-800 uppercase leading-tight">Caisse Magasins Saturée (&gt;500€)</div>
                    </div>
                  )}
                  {moneyAtLivreurs > 300 && (
                    <div className="p-4 bg-destructive/5 border border-destructive/20 rounded-xl flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-destructive" />
                      <div className="text-[10px] font-black text-destructive uppercase leading-tight">Alerte Transit Critique (&gt;300€)</div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="stores">
            <Card className="rounded-2xl overflow-hidden">
              <Table>
                <TableHeader><TableRow className="bg-muted/30"><TableHead className="font-black uppercase text-[10px]">Magasin</TableHead><TableHead className="text-right font-black uppercase text-[10px]">Dépôt en attente</TableHead></TableRow></TableHeader>
                <TableBody>
                  {Object.entries(statsByAgent).map(([id, data]) => (
                    <TableRow key={id}><TableCell className="font-black text-xs uppercase">{data.agentName}</TableCell><TableCell className="text-right font-black text-orange-600">{data.pendingNet.toFixed(2)} €</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="finances">
            <Card className="rounded-2xl">
              <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/10">
                <CardTitle className="text-xl font-black uppercase">Frais Réseau</CardTitle>
                <Dialog open={isExpenseDialogOpen} onOpenChange={setIsExpenseDialogOpen}>
                  <DialogTrigger asChild><Button size="sm" className="gap-2 font-black uppercase text-[10px] h-10 px-6 rounded-xl"><Plus className="w-4 h-4" /> Ajouter un Frais</Button></DialogTrigger>
                  <DialogContent className="rounded-3xl">
                    <DialogHeader><DialogTitle className="text-xl font-black">Nouveau Frais</DialogTitle></DialogHeader>
                    <form onSubmit={handleAddExpense} className="space-y-4 pt-4">
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Catégorie</Label><Select value={expenseData.category} onValueChange={(v: any) => setExpenseData({...expenseData, category: v})}><SelectTrigger className="h-12 rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="TRANSPORT">Fret / Avion</SelectItem><SelectItem value="CARBURANT">Carburant</SelectItem><SelectItem value="AUTRE">Autre</SelectItem></SelectContent></Select></div>
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Libellé</Label><Input value={expenseData.description} onChange={(e) => setExpenseData({...expenseData, description: e.target.value})} className="h-12 rounded-xl" required /></div>
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Montant (€)</Label><Input type="number" step="0.01" value={expenseData.amount} onChange={(e) => setExpenseData({...expenseData, amount: e.target.value})} className="h-12 rounded-xl" required /></div>
                      <Button type="submit" className="w-full h-12 rounded-xl font-black uppercase text-[10px]">Valider</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="bg-muted/10"><TableHead className="font-black uppercase text-[10px]">Nature</TableHead><TableHead className="font-black uppercase text-[10px]">Libellé</TableHead><TableHead className="text-right font-black uppercase text-[10px]">Montant</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {expenses.map((e) => (
                      <TableRow key={e.id}><TableCell className="text-[10px] font-black">{e.category}</TableCell><TableCell className="text-xs font-bold uppercase">{e.description}</TableCell><TableCell className="text-right font-black text-destructive">-{e.amount.toFixed(2)}€</TableCell></TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <RouteGuard allow={['ADMIN']}>
      <AdminDashboardContent />
    </RouteGuard>
  );
}