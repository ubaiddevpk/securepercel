"use client"

import { useState, useMemo, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, CheckCircle2, Loader2, Package, History, Globe, Store, Save, ShieldCheck, ListChecks, ArrowRightLeft, Clock } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Parcel, Remittance } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function AdminScanContent() {
  const [loading, setLoading] = useState(false);
  const [recentScans, setRecentScans] = useState<Parcel[]>([]);

  const { profile } = useAuth();
  const { users, remittances, validateRemittance, createIncomingParcel } = useData();
  
  const [incomingData, setIncomingData] = useState({
    senderName: '', receiverName: '', receiverPhone: '', price: '', agentId: ''
  });

  const currentUser = profile!;
  const agents = users.filter(u => u.role === 'AGENT');

  const pendingRemittances = useMemo(() => remittances.filter(r => r.status === 'PENDING'), [remittances]);
  const history = useMemo(() => remittances.filter(r => r.status === 'VALIDATED').sort((a, b) => (b.validatedAt || 0) - (a.validatedAt || 0)), [remittances]);

  const handleValidateRemittance = async (id: string) => {
    try {
      await validateRemittance(id);
      toast({ title: "Reversement Validé", description: "Les fonds et les colis ont été officiellement réceptionnés." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  const handleCreateIncoming = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const newParcel = await createIncomingParcel({
        senderName: incomingData.senderName,
        receiverName: incomingData.receiverName,
        receiverPhone: incomingData.receiverPhone,
        price: parseFloat(incomingData.price),
        agentId: incomingData.agentId,
      });
      setRecentScans([newParcel, ...recentScans]);
      toast({ title: "Colis Entrant Créé" });
      setIncomingData({ senderName: '', receiverName: '', receiverPhone: '', price: '', agentId: '' });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role={currentUser.role} userName={currentUser.displayName} />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div>
            <h1 className="text-4xl font-black font-headline tracking-tighter">CENTRE DE RÉCEPTION & VALIDATION</h1>
            <p className="text-muted-foreground uppercase text-[10px] font-black tracking-[0.2em] mt-1">Validation des remises physiques et gestion des flux imports</p>
          </div>
          <Tabs defaultValue="validations" className="space-y-6">
            <TabsList className="bg-muted/50 p-1 rounded-xl h-12">
              <TabsTrigger value="validations" className="gap-2 font-bold px-6 relative"><ShieldCheck className="w-4 h-4" /> En Attente {pendingRemittances.length > 0 && <span className="absolute -top-1 -right-1 bg-destructive text-white text-[8px] h-4 w-4 rounded-full flex items-center justify-center animate-pulse border-2 border-background">{pendingRemittances.length}</span>}</TabsTrigger>
              <TabsTrigger value="incoming" className="gap-2 font-bold px-6"><Globe className="w-4 h-4" /> Importation</TabsTrigger>
              <TabsTrigger value="history" className="gap-2 font-bold px-6"><History className="w-4 h-4" /> Historique</TabsTrigger>
            </TabsList>
            <div className="grid lg:grid-cols-4 gap-8">
              <div className="lg:col-span-3">
                <TabsContent value="validations" className="space-y-4">
                  {pendingRemittances.map(r => (
                    <Card key={r.id} className="overflow-hidden border-l-4 border-l-orange-500 shadow-md">
                      <div className="p-6 flex flex-col md:flex-row justify-between items-center gap-6">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-3"><Badge variant="outline" className="font-black uppercase text-[9px] bg-muted/50">{r.fromUserRole}</Badge><h3 className="font-black text-xl uppercase tracking-tighter">{r.fromUserName}</h3></div>
                          <div className="flex gap-4 text-[10px] font-black uppercase text-muted-foreground tracking-widest"><span className="flex items-center gap-1.5"><Package className="w-3.5 h-3.5" /> {r.parcelIds.length} colis</span><span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {new Date(r.timestamp).toLocaleString('fr-FR')}</span></div>
                        </div>
                        <div className="bg-primary/5 px-6 py-4 rounded-2xl border border-primary/10 text-center min-w-[160px]"><div className="text-[9px] font-black uppercase text-muted-foreground mb-1 tracking-widest">Net à Encaisser</div><div className="text-3xl font-black text-primary tracking-tighter">{r.amount.toFixed(2)} €</div></div>
                        <Button onClick={() => handleValidateRemittance(r.id)} size="lg" className="h-16 px-10 font-black uppercase tracking-[0.1em] text-xs gap-3 bg-green-600 hover:bg-green-700 shadow-lg shadow-green-100"><CheckCircle2 className="w-5 h-5" /> Valider & Décharger</Button>
                      </div>
                      <div className="bg-muted/30 px-6 py-3 border-t"><details className="group"><summary className="text-[10px] font-black uppercase text-muted-foreground cursor-pointer flex items-center gap-2">Détails de l'inventaire <Package className="w-3 h-3" /></summary><div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">{r.parcelIds.map(id => <div key={id} className="bg-white p-2 rounded-lg border text-[10px] font-mono font-black text-primary truncate">#{id}</div>)}</div></details></div>
                    </Card>
                  ))}
                  {pendingRemittances.length === 0 && <div className="text-center py-32 border-2 border-dashed rounded-3xl text-muted-foreground bg-muted/5 flex flex-col items-center gap-4 opacity-50"><ShieldCheck className="w-16 h-16" /><p className="font-bold text-lg">Aucune remise en attente</p></div>}
                </TabsContent>
                <TabsContent value="incoming">
                  <Card className="shadow-xl">
                    <CardHeader className="bg-muted/30 border-b"><CardTitle className="text-xl font-black uppercase tracking-tighter flex items-center gap-2"><Globe className="w-6 h-6 text-primary" /> Nouvel Arrivage (Import)</CardTitle></CardHeader>
                    <CardContent className="p-8"><form onSubmit={handleCreateIncoming} className="grid md:grid-cols-2 gap-6"><div className="col-span-2 space-y-2"><Label className="text-xs font-black uppercase ml-1">Expéditeur International</Label><Input value={incomingData.senderName} onChange={(e) => setIncomingData({...incomingData, senderName: e.target.value})} className="h-12 rounded-xl" required /></div><div className="space-y-2"><Label className="text-xs font-black uppercase ml-1">Destinataire Final</Label><Input value={incomingData.receiverName} onChange={(e) => setIncomingData({...incomingData, receiverName: e.target.value})} className="h-12 rounded-xl" required /></div><div className="space-y-2"><Label className="text-xs font-black uppercase ml-1">Téléphone Client</Label><Input value={incomingData.receiverPhone} onChange={(e) => setIncomingData({...incomingData, receiverPhone: e.target.value})} className="h-12 rounded-xl" required /></div><div className="space-y-2"><Label className="text-xs font-black uppercase ml-1">Frais (€)</Label><Input type="number" step="0.01" value={incomingData.price} onChange={(e) => setIncomingData({...incomingData, price: e.target.value})} className="h-12 rounded-xl" required /></div><div className="space-y-2"><Label className="text-xs font-black uppercase ml-1">Destination Magasin</Label><Select value={incomingData.agentId} onValueChange={(v) => setIncomingData({...incomingData, agentId: v})}><SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="Choisir" /></SelectTrigger><SelectContent>{agents.map(a => <SelectItem key={a.uid} value={a.uid}>{a.storeName}</SelectItem>)}</SelectContent></Select></div><Button type="submit" className="col-span-2 h-14 gap-3 mt-4 font-black uppercase tracking-widest text-xs rounded-2xl bg-accent shadow-xl" disabled={loading}>{loading ? <Loader2 className="animate-spin w-5 h-5" /> : <Save className="w-5 h-5" />} Enregistrer l'Import</Button></form></CardContent>
                  </Card>
                </TabsContent>
                <TabsContent value="history">
                  <Card className="shadow-lg overflow-hidden border-none rounded-2xl"><Table><TableHeader><TableRow className="bg-muted/50 border-b-2"><TableHead className="font-black uppercase text-[10px] py-4">Validé le</TableHead><TableHead className="font-black uppercase text-[10px] py-4">Provenance</TableHead><TableHead className="font-black uppercase text-[10px] py-4 text-center">Volume</TableHead><TableHead className="font-black uppercase text-[10px] py-4 text-right">Montant</TableHead><TableHead className="font-black uppercase text-[10px] py-4 text-right">Validé Par</TableHead></TableRow></TableHeader><TableBody>{history.map((r) => (<TableRow key={r.id}><TableCell className="text-[11px] font-bold">{r.validatedAt ? new Date(r.validatedAt).toLocaleString('fr-FR') : '-'}</TableCell><TableCell><div className="flex flex-col"><span className="font-black text-xs uppercase">{r.fromUserName}</span><Badge variant="outline" className="w-fit text-[8px] h-4 font-black px-1.5 uppercase bg-muted/50 border-none">{r.fromUserRole}</Badge></div></TableCell><TableCell className="text-center font-bold text-xs">{r.parcelIds.length} colis</TableCell><TableCell className="text-right font-black text-primary text-sm">{r.amount.toFixed(2)} €</TableCell><TableCell className="text-right text-[10px] font-black uppercase text-muted-foreground">{r.toAdminName}</TableCell></TableRow>))}</TableBody></Table></Card>
                </TabsContent>
              </div>
              <div className="lg:col-span-1 space-y-6">
                <Card className="h-fit shadow-md border-t-4 border-t-primary rounded-2xl"><CardHeader className="bg-primary/5 border-b"><CardTitle className="text-xs font-black uppercase tracking-widest flex items-center gap-2"><History className="w-4 h-4 text-primary" /> Flux Directs Récents</CardTitle></CardHeader><CardContent className="p-0 divide-y">{recentScans.length === 0 ? <div className="p-10 text-[10px] text-center uppercase font-black opacity-30 italic">Aucun scan récent</div> : recentScans.map(p => <div key={p.id} className="p-4 bg-white text-[11px] flex justify-between"><div><div className="font-black font-mono text-primary text-xs">{p.trackingNumber}</div><div className="text-[9px] font-black uppercase text-muted-foreground">{p.agentName}</div></div><Package className="w-4 h-4 opacity-20" /></div>)}</CardContent></Card>
                <div className="p-6 bg-accent rounded-3xl text-white shadow-xl shadow-accent/20"><ShieldCheck className="w-10 h-10 mb-4 opacity-50" /><h3 className="font-black text-xl tracking-tighter mb-2">Sécurité Hub</h3><p className="text-[10px] font-bold uppercase tracking-widest opacity-80 leading-relaxed">Chaque validation est irréversible et enregistrée dans le journal d'audit. Vérifiez physiquement les fonds avant de valider.</p></div>
              </div>
            </div>
          </Tabs>
        </div>
      </main>
    </div>
  );
}

export default function AdminScanPage() {
  return (
    <RouteGuard allow={['ADMIN', 'OPERATOR']}>
      <AdminScanContent />
    </RouteGuard>
  );
}