
"use client"

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Calendar, Info, Search, Filter, Fingerprint, Activity } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function AuditLogsContent() {
  const [searchTerm, setSearchTerm] = useState('');
  const { profile } = useAuth();
  const { auditLogs } = useData();
  const currentUser = profile!;

  const filteredLogs = auditLogs.filter(log => 
    log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="ADMIN" userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-black font-headline tracking-tighter flex items-center gap-3">
              <ShieldCheck className="w-10 h-10 text-primary" /> JOURNAL D'AUDIT SÉCURISÉ
            </h1>
            <p className="text-muted-foreground font-bold uppercase text-xs tracking-widest mt-1">Traçabilité immuable des opérations critiques du système</p>
          </div>
          
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-4 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Rechercher une action, un acteur, un ID..." 
              className="pl-12 h-14 rounded-2xl shadow-xl border-none bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <Card className="shadow-2xl border-none rounded-3xl overflow-hidden">
          <CardHeader className="bg-muted/50 border-b py-8">
            <div className="flex items-center gap-3 text-xs font-black uppercase tracking-[0.2em] text-primary">
              <Activity className="w-5 h-5 animate-pulse" /> Flux de Sécurité en Temps Réel
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 border-b-2">
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Empreinte Temporelle</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Opérateur</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Action Critique</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Détails Systèmes</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] tracking-widest py-4">Signature ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id} className="hover:bg-muted/20 transition-all border-b last:border-none group">
                    <TableCell className="text-[11px] font-black font-mono text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-primary/60" />
                        {new Date(log.timestamp).toLocaleString('fr-FR')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-black text-sm tracking-tight">{log.userName}</span>
                        <Badge variant="outline" className="w-fit text-[8px] h-4 font-black px-1.5 uppercase bg-muted/50 border-none">{log.userRole}</Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-indigo-600 text-white border-none font-black text-[9px] px-3 py-1 uppercase shadow-sm">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 shrink-0 p-1 bg-blue-50 rounded-full">
                          <Info className="w-3 h-3 text-blue-600" />
                        </div>
                        <span className="leading-tight">{log.details}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-[10px] text-muted-foreground group-hover:text-primary transition-colors">
                      <div className="flex items-center justify-end gap-1 font-black">
                        <Fingerprint className="w-3 h-3" />
                        {log.targetId || 'N/A'}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredLogs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-40 text-muted-foreground italic bg-muted/5">
                      <div className="flex flex-col items-center gap-4 opacity-20">
                        <ShieldCheck className="w-20 h-20" />
                        <p className="text-2xl font-black uppercase tracking-tighter">Aucune activité enregistrée</p>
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

export default function AuditLogsPage() {
  return (
    <RouteGuard allow={['ADMIN']}>
      <AuditLogsContent />
    </RouteGuard>
  );
}
