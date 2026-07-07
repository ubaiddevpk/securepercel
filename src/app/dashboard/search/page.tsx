
"use client"

import { useSearchParams } from 'next/navigation';
import { useState, useMemo, Suspense } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { ParcelCard } from '@/components/parcels/ParcelCard';
import { Package, Search, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  
  const { profile } = useAuth();
  const { parcels } = useData();
  const currentUser = profile!;

  const filteredParcels = useMemo(() => {
    if (!query) return [];
    const lowerQuery = query.toLowerCase();
    return parcels.filter(p => 
      p.trackingNumber.toLowerCase().includes(lowerQuery) ||
      p.senderName.toLowerCase().includes(lowerQuery) ||
      p.receiverName.toLowerCase().includes(lowerQuery) ||
      p.destination.toLowerCase().includes(lowerQuery)
    );
  }, [query, parcels]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role={currentUser.role} userName={currentUser.displayName} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <Link href={`/dashboard/${currentUser.role.toLowerCase()}`} className="text-muted-foreground hover:text-primary flex items-center gap-2 mb-4 text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> Retour au dashboard
          </Link>
          <h1 className="text-3xl font-bold font-headline tracking-tight flex items-center gap-3">
            <Search className="w-8 h-8 text-primary" /> 
            Résultats pour "{query}"
          </h1>
          <p className="text-muted-foreground mt-1">
            {filteredParcels.length} colis trouvé(s) correspondant à votre recherche.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredParcels.map((parcel) => (
            <ParcelCard key={parcel.id} parcel={parcel} />
          ))}
        </div>

        {filteredParcels.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed rounded-3xl bg-muted/20">
            <Package className="w-16 h-16 text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-xl font-bold">Aucun résultat trouvé</h3>
            <p className="text-muted-foreground max-w-xs mx-auto mt-2">
              Nous n'avons trouvé aucun colis correspondant au numéro de tracking ou au nom indiqué.
            </p>
            <Link href={`/dashboard/${currentUser.role.toLowerCase()}`} className="mt-6">
              <Button variant="outline">Retourner à l'accueil</Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

export default function SearchResultsPage() {
  return (
    <RouteGuard allow={['ADMIN', 'OPERATOR', 'AGENT', 'LIVREUR']}>
      <Suspense fallback={<div className="p-8 text-center">Chargement des résultats...</div>}>
        <SearchResultsContent />
      </Suspense>
    </RouteGuard>
  );
}
