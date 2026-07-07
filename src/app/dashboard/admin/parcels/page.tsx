"use client"

import { useState, useMemo, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Parcel, ParcelStatus, ParcelDirection } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Package, Globe, ArrowRightLeft, Clock, Truck, CheckCircle, XCircle, Filter, AlertTriangle, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function GlobalParcelsContent() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ParcelStatus | 'ALL'>('ALL');
  const [directionFilter, setDirectionFilter] = useState<ParcelDirection | 'ALL'>('ALL');

  const { profile } = useAuth();
  const { parcels } = useData();
  const currentUser = profile!;

  const filteredParcels = useMemo(() => {
    return parcels.filter(p => {
      const matchesSearch = 
        p.trackingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.senderName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.receiverName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
      const matchesDirection = directionFilter === 'ALL' || p.direction === directionFilter;

      return matchesSearch && matchesStatus && matchesDirection;
    });
  }, [parcels, searchTerm, statusFilter, directionFilter]);

  const getStatusIcon = (status: ParcelStatus) => {
    switch (status) {
      case 'EN_ATTENTE': return <Clock className="w-3 h-3" />;
      case 'RECUPERE': return <Package className="w-3 h-3" />;
      case 'EN_TRANSIT': return <Truck className="w-3 h-3" />;
      case 'LIVRE': return <CheckCircle className="w-3 h-3" />;
      case 'ANNULE': return <XCircle className="w-3 h-3" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role={currentUser.role} userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-black font-headline tracking-tighter flex items-center gap-3">
            <Package className="w-10 h-10 text-primary" /> CONSOLE DE FLUX GLOBAL
          </h1>
          <p className="text-muted-foreground font-bold uppercase text-xs tracking-widest mt-1">Supervision de l'intégralité des transactions du réseau</p>
        </div>

        <Card className="mb-8 shadow-md border-primary/10">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="relative col-span-1 md:col-span-2">
                <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Rechercher par tracking, client, destination..." 
                  className="pl-10 h-12 rounded-xl shadow-inner border-muted"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">État opérationnel</Label>
                <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue placeholder="Filtrer statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Tous les statuts</SelectItem>
                    <SelectItem value="EN_ATTENTE">En Attente</SelectItem>
                    <SelectItem value="RECUPERE">Récupéré / Hub</SelectItem>
                    <SelectItem value="EN_TRANSIT">En Transit</SelectItem>
                    <SelectItem value="LIVRE">Livré Final</SelectItem>
                    <SelectItem value="ANNULE">Annulé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Logistique</Label>
                <Select value={directionFilter} onValueChange={(v: any) => setDirectionFilter(v)}>
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue placeholder="Filtrer direction" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Export & Import</SelectItem>
                    <SelectItem value="SORTANT">Sortant (Export)</SelectItem>
                    <SelectItem value="ENTRANT">Entrant (Import)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-2xl overflow-hidden rounded-2xl border-none">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 border-b-2">
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Référence</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Logistique</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Acteurs (Exp / Dest)</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Point Relay / Magasin</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Statut & Alertes</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest text-right py-4">Valeur</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredParcels.map((p) => (
                  <TableRow key={p.id} className="hover:bg-muted/30 transition-colors border-b last:border-none group">
                    <TableCell className="font-mono font-black text-primary text-base">{p.trackingNumber}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(
                        "gap-1 text-[9px] uppercase font-bold py-1 px-2 border-2",
                        p.direction === 'ENTRANT' ? "border-blue-200 text-blue-700 bg-blue-50" : "border-indigo-200 text-indigo-700 bg-indigo-50"
                      )}>
                        {p.direction === 'ENTRANT' ? <Globe className="w-3 h-3" /> : <ArrowRightLeft className="w-3 h-3" />}
                        {p.direction}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm">De: {p.senderName}</span>
                        <span className="text-muted-foreground text-xs italic">À: {p.receiverName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-black uppercase tracking-tighter">
                      {p.agentName}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-2">
                        <Badge className={cn(
                          "gap-1 text-[9px] uppercase font-black py-1 px-3 border-none shadow-sm w-fit",
                          p.status === 'LIVRE' && "bg-green-600 text-white",
                          p.status === 'ANNULE' && "bg-red-600 text-white",
                          p.status === 'EN_ATTENTE' && "bg-orange-500 text-white",
                          p.status === 'RECUPERE' && "bg-blue-600 text-white",
                          p.status === 'EN_TRANSIT' && "bg-indigo-600 text-white"
                        )}>
                          {getStatusIcon(p.status)}
                          {p.status}
                        </Badge>
                        
                        {p.issueReason && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="destructive" className="gap-1 text-[8px] py-0.5 px-2 cursor-help animate-pulse border-none">
                                  <AlertTriangle className="w-3 h-3" /> ANOMALIE SIGNALÉE
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent className="p-4 max-w-xs space-y-2">
                                <div className="font-black text-[10px] uppercase border-b pb-1">Rapport d'Exception Livreur</div>
                                <div className="text-xs">
                                  <span className="font-bold">Motif :</span> {p.issueReason}
                                </div>
                                <div className="text-xs flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-destructive" />
                                  <span className="font-bold">Localisation :</span> {p.currentLocation}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-black text-lg">
                      {p.price.toFixed(2)} €
                    </TableCell>
                  </TableRow>
                ))}
                {filteredParcels.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-32 text-muted-foreground italic bg-muted/5">
                      <div className="flex flex-col items-center gap-4 opacity-30">
                        <Filter className="w-16 h-16" />
                        <p className="text-xl font-bold">Aucun flux ne correspond à ces critères</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function GlobalParcelsPage() {
  return (
    <RouteGuard allow={['ADMIN', 'OPERATOR']}>
      <GlobalParcelsContent />
    </RouteGuard>
  );
}
