"use client"

import { useState, useMemo, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { 
  QrCode, 
  Truck, 
  Loader2, 
  ShieldCheck, 
  Send,
  Package,
  ArrowRightLeft,
  ChevronRight,
  Globe,
  Store,
  ListChecks
} from 'lucide-react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Parcel } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function LivreurDashboardContent() {
  const { profile } = useAuth();
  const { parcels, users, remitParcelsToAdmin, reportParcelIssue, collectParcelFromAgent, takeParcelForDistribution } = useData();
  const [scanning, setScanning] = useState(false);
  const [settling, setSettling] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState<string>("");
  const [isRemitDialogOpen, setIsRemitDialogOpen] = useState(false);
  const [selectedParcelIds, setSelectedParcelIds] = useState<string[]>([]);
  const [issueReports, setIssueReports] = useState<Record<string, { reason: string, location: string }>>({});
  
  const currentUser = profile!;
  const adminUsers = users.filter(u => u.role === 'ADMIN');
  const allParcels = parcels;
  
  const myCurrentTasks = useMemo(() => 
    allParcels.filter(p => p.livreurId === currentUser.uid && p.status !== 'LIVRE' && p.status !== 'ANNULE'),
    [allParcels, currentUser.uid]
  );

  useEffect(() => {
    if (isRemitDialogOpen) {
      setSelectedParcelIds(myCurrentTasks.map(p => p.id));
    }
  }, [isRemitDialogOpen, myCurrentTasks]);
  
  const totalEncaisseSelectionne = useMemo(() => {
    return myCurrentTasks
      .filter(p => selectedParcelIds.includes(p.id) && p.direction === 'SORTANT')
      .reduce((acc, p) => acc + (p.price - (p.agentCommission || 0)), 0);
  }, [myCurrentTasks, selectedParcelIds]);

  const collectionsByAgent = useMemo(() => {
    return allParcels
      .filter(p => p.status === 'EN_ATTENTE' && p.direction === 'SORTANT')
      .reduce((acc, p) => {
        if (!acc[p.agentId]) acc[p.agentId] = { agentName: p.agentName, parcels: [], netToCollect: 0, urgents: 0 };
        acc[p.agentId].parcels.push(p);
        acc[p.agentId].netToCollect += (p.price - (p.agentCommission || 0));
        if (p.isUrgent) acc[p.agentId].urgents++;
        return acc;
      }, {} as Record<string, { agentName: string, parcels: any[], netToCollect: number, urgents: number }>);
  }, [allParcels]);

  const distributionsToAgent = useMemo(() => {
    return allParcels
      .filter(p => p.status === 'EN_ATTENTE' && p.direction === 'ENTRANT')
      .reduce((acc, p) => {
        if (!acc[p.agentId]) acc[p.agentId] = { agentName: p.agentName, parcels: [] };
        acc[p.agentId].parcels.push(p);
        return acc;
      }, {} as Record<string, { agentName: string, parcels: any[] }>);
  }, [allParcels]);

  const handleRemit = async () => {
    if (!selectedAdminId) return;
    const unselectedIds = myCurrentTasks.filter(p => !selectedParcelIds.includes(p.id)).map(p => p.id);
    const incompleteReports = unselectedIds.some(id => !issueReports[id]?.reason || !issueReports[id]?.location);
    if (incompleteReports) {
      toast({ variant: "destructive", title: "Justificatifs manquants", description: "Veuillez expliquer pourquoi certains colis ne sont pas remis." });
      return;
    }
    setSettling(true);
    try {
      // Colis remis physiquement + reversement financier au siège.
      if (selectedParcelIds.length > 0) {
        await remitParcelsToAdmin({ toAdminId: selectedAdminId, parcelIds: selectedParcelIds, nextStatus: 'EN_TRANSIT' });
      }
      // Colis non remis : on trace l'incident, mais on les laisse assignés
      // au livreur (statut inchangé) pour qu'il puisse régulariser plus tard.
      for (const id of unselectedIds) {
        await reportParcelIssue(id, issueReports[id].reason, issueReports[id].location);
      }
      toast({ title: "Reversement effectué", description: `La balance a été mise à jour avec l'administrateur.` });
      setIsRemitDialogOpen(false);
      setIssueReports({});
      setSelectedParcelIds([]);
      setSelectedAdminId("");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    } finally {
      setSettling(false);
    }
  };

  const handleCollect = async (parcelId: string) => {
    try {
      await collectParcelFromAgent(parcelId);
      toast({ title: "Colis collecté" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  const handleTakeForDistribution = async (parcelId: string) => {
    try {
      await takeParcelForDistribution(parcelId);
      toast({ title: "Colis pris en charge pour distribution" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="LIVREUR" userName={currentUser.displayName} />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div><h1 className="text-3xl font-bold font-headline tracking-tight uppercase">Espace Livreur</h1><p className="text-muted-foreground flex items-center gap-2"><Truck className="w-4 h-4 text-primary" /> Tournées & Collectes</p></div>
          <div className="flex gap-4">
            <Dialog open={isRemitDialogOpen} onOpenChange={setIsRemitDialogOpen}>
              <DialogTrigger asChild><Button disabled={myCurrentTasks.length === 0} variant="outline" className="border-green-600 text-green-700 h-12 shadow-sm"><Send className="w-4 h-4 mr-2" /> Reversement Siège</Button></DialogTrigger>
              <DialogContent className="max-w-2xl rounded-3xl">
                <DialogHeader><DialogTitle className="flex items-center gap-2 font-black uppercase"><ListChecks className="w-5 h-5 text-primary" /> Inventaire de Reversement</DialogTitle><DialogDescription>Tout colis non remis doit être justifié physiquement.</DialogDescription></DialogHeader>
                <div className="py-4 space-y-6">
                  <div className="grid grid-cols-2 gap-4"><div className="p-4 bg-green-50 border border-green-100 rounded-2xl"><p className="text-[10px] font-black uppercase text-green-700 mb-1">Espèces à Verser</p><p className="text-2xl font-black text-green-600">{totalEncaisseSelectionne.toFixed(2)} €</p></div><div className="p-4 bg-muted/50 border rounded-2xl"><p className="text-[10px] font-black uppercase text-muted-foreground mb-1">Colis Sélectionnés</p><p className="text-2xl font-black">{selectedParcelIds.length} / {myCurrentTasks.length}</p></div></div>
                  <ScrollArea className="h-[300px] border rounded-2xl p-4 bg-background">
                    <div className="space-y-4">
                      {myCurrentTasks.map((p) => {
                        const isSelected = selectedParcelIds.includes(p.id);
                        return (
                          <div key={p.id} className="space-y-3 p-3 border-b last:border-none">
                            <div className="flex items-center gap-3"><Checkbox checked={isSelected} onCheckedChange={() => setSelectedParcelIds(prev => isSelected ? prev.filter(id => id !== p.id) : [...prev, p.id])} /><div className="flex-1 flex justify-between items-center"><span className="font-mono font-bold text-sm">{p.trackingNumber}</span><span className="font-black text-xs">{p.direction === 'SORTANT' ? `${(p.price - (p.agentCommission || 0)).toFixed(2)} €` : 'Distrib.'}</span></div></div>
                            {!isSelected && <div className="grid grid-cols-2 gap-3 pl-7"><Input placeholder="Motif..." className="h-9 text-xs" value={issueReports[p.id]?.reason || ''} onChange={(e) => setIssueReports({...issueReports, [p.id]: {...issueReports[p.id], reason: e.target.value}})} /><Input placeholder="Où est le colis ?" className="h-9 text-xs" value={issueReports[p.id]?.location || ''} onChange={(e) => setIssueReports({...issueReports, [p.id]: {...issueReports[p.id], location: e.target.value}})} /></div>}
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                  <div className="space-y-2"><Label className="text-xs font-black uppercase">Administrateur Témoin</Label><Select value={selectedAdminId} onValueChange={setSelectedAdminId}><SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="Choisir admin" /></SelectTrigger><SelectContent>{adminUsers.map(a => <SelectItem key={a.uid} value={a.uid}>{a.displayName}</SelectItem>)}</SelectContent></Select></div>
                </div>
                <DialogFooter><Button onClick={handleRemit} className="w-full h-12 font-black uppercase text-xs" disabled={settling || !selectedAdminId}>{settling ? <Loader2 className="animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-2" />} Valider passage au siège</Button></DialogFooter>
              </DialogContent>
            </Dialog>
            <Button className="h-12 bg-accent shadow-lg shadow-accent/20 font-bold gap-2"><QrCode className="w-5 h-5" /> Scanner</Button>
          </div>
        </div>
        <Tabs defaultValue="collect" className="space-y-6">
          <TabsList className="bg-muted/50 w-full max-w-md p-1 rounded-xl"><TabsTrigger value="collect" className="flex-1 gap-2 font-bold uppercase text-[10px]"><ArrowRightLeft className="w-4 h-4" /> Collectes</TabsTrigger><TabsTrigger value="distribute" className="flex-1 gap-2 font-bold uppercase text-[10px]"><Package className="w-4 h-4" /> Distribution</TabsTrigger></TabsList>
          <TabsContent value="collect" className="space-y-4">
            {Object.entries(collectionsByAgent).map(([id, data]) => (
              <Card key={id} className={cn("border-l-4 transition-all hover:shadow-lg", data.parcels.length >= 10 || data.urgents > 0 ? "border-l-destructive" : "border-l-orange-500")}>
                <div className="p-5 flex justify-between items-center"><div><h3 className="font-black text-lg uppercase flex items-center gap-2"><Store className="w-5 h-5 text-orange-600" /> {data.agentName}</h3><div className="flex gap-2 mt-2"><Badge variant="secondary" className="text-[10px] font-bold">{data.parcels.length} COLIS</Badge>{data.urgents > 0 && <Badge variant="destructive" className="text-[10px] animate-pulse">URGENTS</Badge>}</div></div><div className="text-right"><p className="text-[10px] text-muted-foreground uppercase font-black mb-1">Net à Collecter</p><p className="text-2xl font-black text-orange-600 tracking-tighter">{data.netToCollect.toFixed(2)} €</p></div></div>
                <div className="px-5 pb-5 space-y-2 border-t pt-4">
                  {data.parcels.map((p: Parcel) => (
                    <div key={p.id} className="flex items-center justify-between text-xs bg-muted/20 rounded-xl px-4 py-2">
                      <span className="font-mono font-bold">{p.trackingNumber}</span>
                      <Button size="sm" variant="outline" className="h-8 text-[10px] font-black uppercase" onClick={() => handleCollect(p.id)}>Collecter</Button>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
            {Object.keys(collectionsByAgent).length === 0 && (
              <div className="py-16 text-center border-2 border-dashed rounded-3xl text-muted-foreground text-xs font-black uppercase opacity-20">Aucune collecte en attente</div>
            )}
          </TabsContent>
          <TabsContent value="distribute" className="space-y-4">
            {Object.entries(distributionsToAgent).map(([id, data]) => (
              <Card key={id} className="border-l-4 border-l-blue-600 hover:shadow-lg transition-all group">
                <div className="p-5 flex justify-between items-center"><div><h3 className="font-black text-lg uppercase flex items-center gap-2"><Globe className="w-5 h-5 text-blue-600" /> Vers {data.agentName}</h3><p className="text-xs text-muted-foreground mt-1">{data.parcels.length} colis importés à dispatcher</p></div></div>
                <div className="px-5 pb-5 space-y-2 border-t pt-4">
                  {data.parcels.map((p: Parcel) => (
                    <div key={p.id} className="flex items-center justify-between text-xs bg-muted/20 rounded-xl px-4 py-2">
                      <span className="font-mono font-bold">{p.trackingNumber}</span>
                      <Button size="sm" variant="outline" className="h-8 text-[10px] font-black uppercase" onClick={() => handleTakeForDistribution(p.id)}>Prendre en charge</Button>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
            {Object.keys(distributionsToAgent).length === 0 && (
              <div className="py-16 text-center border-2 border-dashed rounded-3xl text-muted-foreground text-xs font-black uppercase opacity-20">Aucune distribution en attente</div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function LivreurDashboard() {
  return (
    <RouteGuard allow={['LIVREUR']}>
      <LivreurDashboardContent />
    </RouteGuard>
  );
}