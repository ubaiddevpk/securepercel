
"use client"

import { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Truck, CheckCircle2, MapPin, History, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function LivreurHistoryContent() {
  const [searchTerm, setSearchTerm] = useState('');
  const { profile } = useAuth();
  const { parcels } = useData();
  const currentUser = profile!;
  
  const history = parcels.filter(p => 
    p.livreurId === currentUser.uid && 
    (p.status === 'LIVRE' || p.status === 'RECUPERE')
  );

  const filteredHistory = history.filter(p => 
    p.trackingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.receiverName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="LIVREUR" userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">Historique de Tournée</h1>
            <p className="text-muted-foreground flex items-center gap-2"><History className="w-4 h-4" /> Vos livraisons et collectes terminées</p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Rechercher par tracking..." 
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <Card className="shadow-lg overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Date</TableHead>
                  <TableHead>Tracking</TableHead>
                  <TableHead>Destinataire</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Prix</TableHead>
                  <TableHead className="text-right">Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHistory.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-primary">{p.trackingNumber}</TableCell>
                    <TableCell className="text-sm font-medium">{p.receiverName}</TableCell>
                    <TableCell className="text-xs">
                      <div className="flex items-center gap-1"><MapPin className="w-3 h-3 text-muted-foreground" /> {p.destination}</div>
                    </TableCell>
                    <TableCell className="font-bold">{p.price.toFixed(2)} €</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 gap-1 uppercase text-[9px]">
                        <CheckCircle2 className="w-3 h-3" /> {p.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredHistory.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-20 text-muted-foreground italic">
                      Aucun historique trouvé.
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

export default function LivreurHistoryPage() {
  return (
    <RouteGuard allow={['LIVREUR']}>
      <LivreurHistoryContent />
    </RouteGuard>
  );
}
