"use client"

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Package, 
  ShieldCheck, 
  QrCode, 
  ArrowRightLeft, 
  Globe, 
  Clock, 
  Boxes,
  Activity,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function OperatorDashboardContent() {
  const { profile } = useAuth();
  const { parcels, remittances } = useData();
  const currentUser = profile!;
  
  const totalParcels = parcels.length;
  const pendingValidations = remittances.filter(r => r.status === 'PENDING').length;
  const inTransit = parcels.filter(p => p.status === 'RECUPERE' || p.status === 'EN_TRANSIT').length;
  const deliveredToday = parcels.filter(p => p.status === 'LIVRE').length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="OPERATOR" userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-10">
          <h1 className="text-3xl font-black uppercase tracking-tighter">Console Opérateur Hub</h1>
          <p className="text-muted-foreground text-xs font-black uppercase tracking-widest mt-1">Supervision opérationnelle et validation des flux</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-10">
          <Card className="border-none shadow-xl bg-white rounded-3xl overflow-hidden">
            <CardHeader className="p-6 pb-2">
              <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">En attente validation</div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="flex items-center justify-between">
                <div className="text-4xl font-black text-orange-600 tracking-tighter">{pendingValidations}</div>
                <div className="p-3 bg-orange-50 rounded-2xl">
                  <QrCode className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl bg-white rounded-3xl overflow-hidden">
            <CardHeader className="p-6 pb-2">
              <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Volume Global</div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="flex items-center justify-between">
                <div className="text-4xl font-black tracking-tighter">{totalParcels}</div>
                <div className="p-3 bg-primary/5 rounded-2xl">
                  <Boxes className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl bg-white rounded-3xl overflow-hidden">
            <CardHeader className="p-6 pb-2">
              <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">En Transit</div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="flex items-center justify-between">
                <div className="text-4xl font-black text-indigo-600 tracking-tighter">{inTransit}</div>
                <div className="p-3 bg-indigo-50 rounded-2xl">
                  <Activity className="w-6 h-6 text-indigo-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl bg-white rounded-3xl overflow-hidden">
            <CardHeader className="p-6 pb-2">
              <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Livrés</div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="flex items-center justify-between">
                <div className="text-4xl font-black text-green-600 tracking-tighter">{deliveredToday}</div>
                <div className="p-3 bg-green-50 rounded-2xl">
                  <ShieldCheck className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="border-none shadow-2xl rounded-3xl bg-primary text-primary-foreground p-8">
            <div className="space-y-6">
              <h2 className="text-2xl font-black uppercase tracking-tighter">Actions Prioritaires</h2>
              <div className="grid gap-4">
                <Link href="/dashboard/admin/scan">
                  <Button variant="secondary" className="w-full h-16 rounded-2xl font-black uppercase text-xs gap-3 shadow-lg">
                    <QrCode className="w-5 h-5" /> Accéder au centre de validation
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Button>
                </Link>
                <Link href="/dashboard/admin/parcels">
                  <Button variant="secondary" className="w-full h-16 rounded-2xl font-black uppercase text-xs gap-3 shadow-lg">
                    <Boxes className="w-5 h-5" /> Consulter le flux global
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Button>
                </Link>
              </div>
            </div>
          </Card>

          <Card className="border-none shadow-2xl rounded-3xl bg-white p-8">
            <div className="space-y-6">
              <h2 className="text-2xl font-black uppercase tracking-tighter">Derniers Mouvements</h2>
              <div className="space-y-4">
                {parcels.slice(0, 3).map(p => (
                  <div key={p.id} className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl border border-muted/30">
                    <div>
                      <div className="font-mono font-black text-primary text-sm">{p.trackingNumber}</div>
                      <div className="text-[10px] font-bold text-muted-foreground uppercase mt-1">{p.receiverName}</div>
                    </div>
                    <Badge variant="outline" className="text-[9px] uppercase font-black bg-white border-none shadow-sm">
                      {p.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default function OperatorDashboard() {
  return (
    <RouteGuard allow={['OPERATOR']}>
      <OperatorDashboardContent />
    </RouteGuard>
  );
}
