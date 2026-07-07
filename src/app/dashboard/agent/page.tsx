
"use client"

import { useState, useEffect, useMemo, useRef } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { ParcelCard } from '@/components/parcels/ParcelCard';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Wallet, 
  Package, 
  Banknote, 
  Landmark, 
  History, 
  Send, 
  UserCheck,
  Loader2,
  Globe,
  ArrowRightLeft,
  ListChecks,
  CheckCircle2
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { Parcel } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function AgentDashboardContent() {
  const { profile } = useAuth();
  const { parcels, users, cancelParcel, deliverToClient, remitParcelsToAdmin } = useData();
  const [isRemitDialogOpen, setIsRemitDialogOpen] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState<string>("");
  const [settling, setSettling] = useState(false);
  const [selectedParcelIds, setSelectedParcelIds] = useState<string[]>([]);
  
  const currentUser = profile!;
  const adminUsers = users.filter(u => u.role === 'ADMIN');
  
  const allParcels = useMemo(() => parcels.filter(p => p.agentId === currentUser.uid), [parcels, currentUser.uid]);
  
  const myOutgoing = useMemo(() => allParcels.filter(p => p.direction === 'SORTANT'), [allParcels]);
  const myIncoming = useMemo(() => allParcels.filter(p => p.direction === 'ENTRANT' && p.status !== 'ANNULE'), [allParcels]);
  
  const candidatesForRemit = useMemo(() => 
    myOutgoing.filter(p => p.status === 'EN_ATTENTE'),
    [myOutgoing]
  );

  useEffect(() => {
    if (isRemitDialogOpen) {
      const newIds = candidatesForRemit.map(p => p.id);
      setSelectedParcelIds(newIds);
    }
  }, [isRemitDialogOpen, candidatesForRemit]);
  
  const currentRemittanceTotal = useMemo(() => {
    return candidatesForRemit
      .filter(p => selectedParcelIds.includes(p.id))
      .reduce((acc, p) => acc + (p.price - (p.agentCommission || 0)), 0);
  }, [candidatesForRemit, selectedParcelIds]);

  const totalSales = useMemo(() => myOutgoing.filter(p => p.status !== 'ANNULE').reduce((acc, p) => acc + p.price, 0), [myOutgoing]);
  const totalCommission = useMemo(() => myOutgoing.filter(p => p.status !== 'ANNULE').reduce((acc, p) => acc + (p.agentCommission || 0), 0), [myOutgoing]);
  const pendingRemittanceGlobal = useMemo(() => candidatesForRemit.reduce((acc, p) => acc + (p.price - (p.agentCommission || 0)), 0), [candidatesForRemit]);

  const handleCancel = async (id: string) => {
    try {
      await cancelParcel(id);
      toast({ title: "Colis annulé" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  const handleDirectRemit = async () => {
    if (!selectedAdminId || selectedParcelIds.length === 0) return;
    setSettling(true);
    try {
      await remitParcelsToAdmin({ toAdminId: selectedAdminId, parcelIds: selectedParcelIds, nextStatus: 'RECUPERE' });
      toast({
        title: "Dépôt au siège réussi",
        description: `${selectedParcelIds.length} colis ont été remis.`
      });
      setIsRemitDialogOpen(false);
      setSelectedAdminId("");
      setSelectedParcelIds([]);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    } finally {
      setSettling(false);
    }
  };

  const toggleParcelSelection = (id: string) => {
    setSelectedParcelIds(prev => 
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  const handleDeliverToClient = async (id: string) => {
    try {
      await deliverToClient(id);
      toast({ title: "Colis livré !" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="AGENT" userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tighter">Mon Magasin</h1>
            <p className="text-muted-foreground text-[10px] font-black uppercase tracking-widest">{currentUser.storeName}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto">
            <Dialog open={isRemitDialogOpen} onOpenChange={setIsRemitDialogOpen}>
              <DialogTrigger asChild>
                <Button disabled={pendingRemittanceGlobal === 0} variant="outline" className="h-12 border-primary text-primary font-black uppercase text-[10px]">
                  <Send className="w-4 h-4 mr-2" /> Dépôt Siège
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md rounded-3xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-black uppercase flex items-center gap-2">
                    <ListChecks className="w-5 h-5 text-primary" /> Inventaire
                  </DialogTitle>
                </DialogHeader>
                
                <div className="py-4 space-y-6">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 bg-primary/5 border rounded-2xl">
                      <p className="text-[8px] font-black uppercase text-muted-foreground mb-1">Total Net</p>
                      <p className="text-xl font-black text-primary">{currentRemittanceTotal.toFixed(2)}€</p>
                    </div>
                    <div className="p-4 bg-muted/50 border rounded-2xl text-center">
                      <p className="text-[8px] font-black uppercase text-muted-foreground mb-1">Colis</p>
                      <p className="text-xl font-black">{selectedParcelIds.length}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase">Sélection des tracking</Label>
                    <ScrollArea className="h-48 rounded-xl border p-3">
                      <div className="space-y-3">
                        {candidatesForRemit.map((p) => (
                          <div key={p.id} className="flex items-center gap-3 border-b pb-2 last:border-none">
                            <Checkbox 
                              id={`select-${p.id}`}
                              checked={selectedParcelIds.includes(p.id)}
                              onCheckedChange={() => toggleParcelSelection(p.id)}
                            />
                            <div className="flex-1 flex justify-between items-center text-xs">
                              <label htmlFor={`select-${p.id}`} className="font-mono font-bold cursor-pointer">
                                {p.trackingNumber}
                              </label>
                              <span className="font-black">{(p.price - (p.agentCommission || 0)).toFixed(2)}€</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase">Administrateur</Label>
                    <Select value={selectedAdminId} onValueChange={setSelectedAdminId}>
                      <SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="Choisir" /></SelectTrigger>
                      <SelectContent>
                        {adminUsers.map(a => <SelectItem key={a.uid} value={a.uid}>{a.displayName}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <DialogFooter>
                  <Button onClick={handleDirectRemit} disabled={settling || !selectedAdminId || selectedParcelIds.length === 0} className="w-full h-12 rounded-xl font-black uppercase text-[10px]">
                    {settling ? <Loader2 className="animate-spin" /> : "Confirmer le dépôt"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Link href="/dashboard/agent/create" className="w-full">
              <Button className="w-full h-12 bg-accent shadow-lg shadow-accent/20 font-black uppercase text-[10px]">
                <Plus className="w-4 h-4 mr-2" /> Nouveau Colis
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-b-4 border-b-blue-500 shadow-sm rounded-2xl">
            <CardHeader className="p-4 pb-1"><CardTitle className="text-[8px] font-black uppercase text-muted-foreground">Ventes</CardTitle></CardHeader>
            <CardContent className="p-4 pt-0"><div className="text-lg font-black">{totalSales.toFixed(0)}€</div></CardContent>
          </Card>
          <Card className="border-b-4 border-b-primary shadow-sm rounded-2xl">
            <CardHeader className="p-4 pb-1"><CardTitle className="text-[8px] font-black uppercase text-muted-foreground">Gains</CardTitle></CardHeader>
            <CardContent className="p-4 pt-0"><div className="text-lg font-black text-primary">{totalCommission.toFixed(0)}€</div></CardContent>
          </Card>
          <Card className="border-b-4 border-b-orange-600 shadow-sm rounded-2xl">
            <CardHeader className="p-4 pb-1"><CardTitle className="text-[8px] font-black uppercase text-muted-foreground">À Verser</CardTitle></CardHeader>
            <CardContent className="p-4 pt-0"><div className="text-lg font-black text-orange-600">{pendingRemittanceGlobal.toFixed(0)}€</div></CardContent>
          </Card>
          <Card className="border-b-4 border-b-green-600 shadow-sm rounded-2xl">
            <CardHeader className="p-4 pb-1"><CardTitle className="text-[8px] font-black uppercase text-muted-foreground">Arrivages</CardTitle></CardHeader>
            <CardContent className="p-4 pt-0"><div className="text-lg font-black text-green-600">{myIncoming.filter(p => p.status !== 'LIVRE').length}</div></CardContent>
          </Card>
        </div>

        <Tabs defaultValue="outgoing" className="space-y-6">
          <TabsList className="bg-muted/50 p-1 rounded-xl w-full sm:w-auto">
            <TabsTrigger value="outgoing" className="flex-1 sm:flex-none gap-2 px-6 font-bold text-[10px] uppercase"><ArrowRightLeft className="w-4 h-4" /> Envois</TabsTrigger>
            <TabsTrigger value="incoming" className="flex-1 sm:flex-none gap-2 px-6 font-bold text-[10px] uppercase"><Globe className="w-4 h-4" /> Clients</TabsTrigger>
          </TabsList>

          <TabsContent value="outgoing">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myOutgoing.map((p) => (
                <ParcelCard 
                  key={p.id} 
                  parcel={p} 
                  onAction={p.status === 'EN_ATTENTE' ? handleCancel : undefined}
                  actionLabel={p.status === 'EN_ATTENTE' ? "Annuler" : undefined}
                />
              ))}
              {myOutgoing.length === 0 && (
                <div className="col-span-full py-20 text-center border-2 border-dashed rounded-3xl text-muted-foreground text-xs font-black uppercase opacity-20">
                  Aucun colis sortant
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="incoming">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myIncoming.map((p) => (
                <ParcelCard 
                  key={p.id} 
                  parcel={p} 
                  onAction={p.status !== 'LIVRE' ? () => handleDeliverToClient(p.id) : undefined}
                  actionLabel={p.status !== 'LIVRE' ? "Livrer Client" : "Livré"}
                />
              ))}
              {myIncoming.length === 0 && (
                <div className="col-span-full py-20 text-center border-2 border-dashed rounded-3xl text-muted-foreground text-xs font-black uppercase opacity-20">
                  Aucun colis entrant
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function AgentDashboard() {
  return (
    <RouteGuard allow={['AGENT']}>
      <AgentDashboardContent />
    </RouteGuard>
  );
}
