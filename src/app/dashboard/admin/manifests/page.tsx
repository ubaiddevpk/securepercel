"use client"

import { useState, useMemo, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { CustomsManifest } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  FileText, 
  Plus, 
  Search, 
  Download, 
  History, 
  CheckCircle2, 
  Calendar,
  Boxes
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function CustomsManifestsContent() {
  const [selectedParcelIds, setSelectedParcelIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [manifestPeriod, setManifestPeriod] = useState<'HEBDOMADAIRE' | 'TRIMESTRIEL' | 'PONCTUEL'>('HEBDOMADAIRE');
  const [activeTab, setActiveTab] = useState('create');
  
  const [manualWeight, setManualWeight] = useState<string>('0');
  const [manualValue, setManualValue] = useState<string>('0');

  const { profile } = useAuth();
  const { parcels, manifests, generateManifest } = useData();
  const currentUser = profile!;

  const exportableParcels = useMemo(() => 
    parcels.filter(p => p.direction === 'SORTANT' && (p.status === 'RECUPERE' || p.status === 'EN_TRANSIT')),
    [parcels]
  );

  const filteredExportable = useMemo(() => 
    exportableParcels.filter(p => 
      p.trackingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.receiverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    [exportableParcels, searchTerm]
  );

  const calculatedStats = useMemo(() => {
    const selected = exportableParcels.filter(p => selectedParcelIds.includes(p.id));
    return selected.reduce((acc, p) => ({
      count: acc.count + 1,
      weight: acc.weight + (p.weight || 0),
      value: acc.value + p.price
    }), { count: 0, weight: 0, value: 0 });
  }, [exportableParcels, selectedParcelIds]);

  useEffect(() => {
    setManualWeight(calculatedStats.weight.toFixed(1));
    setManualValue(calculatedStats.value.toFixed(2));
  }, [calculatedStats]);

  const toggleParcel = (id: string) => {
    setSelectedParcelIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
  };

  const handleSelectAll = () => {
    if (selectedParcelIds.length === filteredExportable.length) {
      setSelectedParcelIds([]);
    } else {
      setSelectedParcelIds(filteredExportable.map(p => p.id));
    }
  };

  const handleGenerateManifest = async () => {
    if (selectedParcelIds.length === 0) {
      toast({ variant: "destructive", title: "Erreur", description: "Veuillez sélectionner au moins un colis." });
      return;
    }

    try {
      await generateManifest({
        parcelIds: selectedParcelIds,
        totalWeight: parseFloat(manualWeight) || 0,
        totalValue: parseFloat(manualValue) || 0,
        period: manifestPeriod,
      });
      setSelectedParcelIds([]);
      setActiveTab('history');
      toast({ title: "Manifeste Généré" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="ADMIN" userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-black font-headline tracking-tighter flex items-center gap-3 uppercase">
            <FileText className="w-10 h-10 text-primary" /> Manifestes Douaniers
          </h1>
          <p className="text-muted-foreground font-bold uppercase text-xs tracking-widest mt-1">Édition des listes d'exportation avec ajustement des totaux</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/50 p-1 rounded-xl h-12">
            <TabsTrigger value="create" className="gap-2 font-black uppercase text-[10px] px-8"><Plus className="w-4 h-4" /> Nouveau Manifeste</TabsTrigger>
            <TabsTrigger value="history" className="gap-2 font-black uppercase text-[10px] px-8"><History className="w-4 h-4" /> Historique</TabsTrigger>
          </TabsList>

          <TabsContent value="create" className="space-y-8">
            <div className="grid lg:grid-cols-4 gap-8">
              <Card className="lg:col-span-3 rounded-3xl overflow-hidden border-none shadow-xl">
                <CardHeader className="bg-muted/30 border-b p-6 flex flex-col md:flex-row justify-between items-center gap-4">
                  <div>
                    <CardTitle className="text-xl font-black uppercase tracking-tighter">Sélection des colis</CardTitle>
                    <CardDescription className="text-xs font-bold uppercase">Cochez les colis à inclure dans l'exportation</CardDescription>
                  </div>
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Rechercher..." className="pl-10 h-12 rounded-xl" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="max-h-[500px] overflow-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-white z-10"><TableRow className="bg-muted/10"><TableHead className="w-[50px]"><Checkbox checked={selectedParcelIds.length === filteredExportable.length && filteredExportable.length > 0} onCheckedChange={handleSelectAll} /></TableHead><TableHead className="font-black uppercase text-[10px]">Contenu / Tracking</TableHead><TableHead className="font-black uppercase text-[10px]">Poids (KG)</TableHead><TableHead className="text-right font-black uppercase text-[10px]">Valeur (€)</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {filteredExportable.map((p) => (
                          <TableRow key={p.id} className={selectedParcelIds.includes(p.id) ? 'bg-primary/5' : ''}>
                            <TableCell><Checkbox checked={selectedParcelIds.includes(p.id)} onCheckedChange={() => toggleParcel(p.id)} /></TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-black text-primary text-xs">{p.trackingNumber}</span>
                                <Badge variant="outline" className="w-fit text-[8px] font-black uppercase border-none bg-muted/50 mt-1"><Boxes className="w-3 h-3 mr-1" /> {p.category}</Badge>
                              </div>
                            </TableCell>
                            <TableCell className="font-bold text-xs">{p.weight?.toFixed(1) || '0.0'} kg</TableCell>
                            <TableCell className="text-right font-black text-xs text-primary">{p.price.toFixed(2)} €</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card className="shadow-xl rounded-3xl border-none bg-primary text-primary-foreground p-6">
                  <div className="space-y-6">
                    <div className="flex justify-between items-end border-b border-white/20 pb-4">
                      <div className="text-[10px] font-black uppercase">Sélection</div>
                      <div className="text-3xl font-black">{calculatedStats.count} <span className="text-sm">pcs</span></div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-white/70">Poids Total Manuel (KG)</Label>
                      <Input type="number" step="0.1" value={manualWeight} onChange={(e) => setManualWeight(e.target.value)} className="bg-white/10 border-white/20 text-white font-black h-12 rounded-xl" />
                      <p className="text-[8px] font-bold opacity-50 uppercase">Calculé: {calculatedStats.weight.toFixed(1)} kg</p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-white/70">Valeur Totale Manuelle (€)</Label>
                      <Input type="number" step="0.01" value={manualValue} onChange={(e) => setManualValue(e.target.value)} className="bg-white/10 border-white/20 text-white font-black h-12 rounded-xl" />
                      <p className="text-[8px] font-bold opacity-50 uppercase">Calculé: {calculatedStats.value.toFixed(2)} €</p>
                    </div>
                  </div>
                </Card>
                <div className="space-y-4">
                  <Label className="text-[10px] font-black uppercase">Période</Label>
                  <Select value={manifestPeriod} onValueChange={(v: any) => setManifestPeriod(v)}><SelectTrigger className="h-12 rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="HEBDOMADAIRE">Hebdomadaire</SelectItem><SelectItem value="TRIMESTRIEL">Trimestriel</SelectItem><SelectItem value="PONCTUEL">Saisie Ponctuelle</SelectItem></SelectContent></Select>
                  <Button onClick={handleGenerateManifest} disabled={selectedParcelIds.length === 0} className="w-full h-14 rounded-2xl font-black uppercase text-[10px] bg-accent shadow-xl shadow-accent/20">Finaliser le Manifeste</Button>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history">
            <Card className="shadow-2xl rounded-3xl overflow-hidden border-none bg-white">
              <Table>
                <TableHeader><TableRow className="bg-muted/50"><TableHead className="font-black uppercase text-[10px] py-4">N° Manifeste</TableHead><TableHead className="font-black uppercase text-[10px] py-4">Période</TableHead><TableHead className="font-black uppercase text-[10px] py-4 text-center">Colis</TableHead><TableHead className="font-black uppercase text-[10px] py-4 text-right">Valeur Déclarée</TableHead><TableHead className="font-black uppercase text-[10px] py-4 text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {manifests.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-black text-primary text-sm">{m.manifestNumber}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[9px] font-black uppercase border-2 border-indigo-100 text-indigo-700 bg-indigo-50">{m.period}</Badge></TableCell>
                      <TableCell className="text-center font-black text-xs">{m.parcelIds.length} pcs</TableCell>
                      <TableCell className="text-right font-black text-sm">{m.totalValue.toFixed(2)} €</TableCell>
                      <TableCell className="text-right"><Button variant="ghost" size="icon" className="h-10 w-10 p-0 rounded-xl hover:bg-primary/10 hover:text-primary"><Download className="w-4 h-4" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function CustomsManifestsPage() {
  return (
    <RouteGuard allow={['ADMIN']}>
      <CustomsManifestsContent />
    </RouteGuard>
  );
}