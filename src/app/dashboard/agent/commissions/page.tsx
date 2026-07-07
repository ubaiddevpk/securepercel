
"use client"

import { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Wallet, TrendingUp, Calendar, ArrowUpRight, History, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function AgentCommissionsContent() {
  const { profile } = useAuth();
  const { parcels } = useData();
  const currentUser = profile!;
  
  // Only non-cancelled parcels generate commission
  const myParcels = parcels.filter(p => p.agentId === currentUser.uid && p.status !== 'ANNULE');
  const totalEarned = myParcels.reduce((acc, p) => acc + (p.agentCommission || 0), 0);
  
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="AGENT" userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">Mes Commissions</h1>
            <p className="text-muted-foreground">Suivi détaillé de vos revenus {currentUser.storeName}</p>
          </div>
          <Button className="gap-2">
            <Download className="w-4 h-4" /> Exporter PDF
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-primary text-primary-foreground shadow-xl border-none">
            <CardHeader className="pb-2">
              <CardDescription className="text-primary-foreground/70 flex items-center gap-2">
                <Wallet className="w-4 h-4" /> Total Cumulé
              </CardDescription>
              <CardTitle className="text-4xl font-black">{totalEarned.toFixed(2)} €</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +12% par rapport au mois dernier
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md border-primary/10">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2"><Calendar className="w-4 h-4" /> Ce mois-ci</CardDescription>
              <CardTitle className="text-2xl font-bold">{(totalEarned * 0.4).toFixed(2)} €</CardTitle>
            </CardHeader>
          </Card>

          <Card className="shadow-md border-primary/10">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2"><ArrowUpRight className="w-4 h-4" /> Taux Actuel</CardDescription>
              <CardTitle className="text-2xl font-bold">{currentUser.commissionRate}%</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" /> Historique des Gains
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Date</TableHead>
                  <TableHead>Tracking</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Prix Colis</TableHead>
                  <TableHead className="text-right">Votre Commission</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myParcels.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="font-mono font-bold">{p.trackingNumber}</TableCell>
                    <TableCell className="text-sm">{p.receiverName}</TableCell>
                    <TableCell>{p.price.toFixed(2)} €</TableCell>
                    <TableCell className="text-right font-black text-primary">
                      +{(p.agentCommission || 0).toFixed(2)} €
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function AgentCommissionsPage() {
  return (
    <RouteGuard allow={['AGENT']}>
      <AgentCommissionsContent />
    </RouteGuard>
  );
}
