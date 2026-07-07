
"use client"

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShieldCheck, Search, Package, MapPin, Clock, ArrowLeft, Truck, CheckCircle, Globe, History, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Parcel } from '@/lib/types';

export default function TrackingPage() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<Parcel | null | 'not_found'>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    setLoading(true);
    try {
      // TODO-FIREBASE: lookup direct par ID de document (le tracking number
      // EST l'ID, voir DataContext.createOutgoingParcel) — accessible sans
      // connexion grâce à `allow get: if true` dans firestore.rules, sans
      // jamais autoriser à lister toute la collection publiquement.
      const snap = await getDoc(doc(db, 'parcels', query.toUpperCase()));
      setResult(snap.exists() ? ({ id: snap.id, ...snap.data() } as Parcel) : 'not_found');
    } catch {
      setResult('not_found');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { label: 'Enregistré', icon: Package, status: 'EN_ATTENTE' },
    { label: 'Collecté', icon: Truck, status: 'RECUPERE' },
    { label: 'Transit', icon: Globe, status: 'EN_TRANSIT' },
    { label: 'Livré', icon: CheckCircle, status: 'LIVRE' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-2xl">
        <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary mb-10 transition-colors font-bold text-sm">
          <ArrowLeft className="w-4 h-4" /> Retour à l'accueil
        </Link>

        <div className="text-center mb-12">
          <div className="bg-primary/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-5xl font-black font-headline tracking-tighter mb-4">PORTAIL DE SUIVI</h1>
          <p className="text-muted-foreground font-medium uppercase text-[10px] tracking-[0.2em]">Traçabilité immuable du réseau SecureParcel</p>
        </div>

        <Card className="shadow-2xl border-primary/10 mb-8 overflow-hidden rounded-3xl bg-white/50 backdrop-blur-xl">
          <CardHeader className="bg-muted/50 py-10 border-b">
            <form onSubmit={handleTrack} className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-4 h-5 w-5 text-muted-foreground" />
                <Input 
                  value={query} 
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="N° de Tracking (ex: SP-12345678)" 
                  className="pl-12 h-14 text-lg font-black font-mono border-2 focus:border-primary rounded-2xl bg-white" 
                />
              </div>
              <Button type="submit" disabled={loading} size="lg" className="bg-primary hover:bg-primary/90 px-10 h-14 rounded-2xl font-black uppercase text-xs tracking-widest">
                {loading ? "Recherche..." : "Suivre"}
              </Button>
            </form>
          </CardHeader>

          <CardContent className="p-10">
            {!result && (
              <div className="text-center py-12 text-muted-foreground flex flex-col items-center gap-4 opacity-50">
                <Package className="w-16 h-16" />
                <p className="font-bold text-sm uppercase tracking-widest">En attente de votre numéro de colis</p>
              </div>
            )}

            {result === 'not_found' && (
              <div className="text-center py-12 bg-red-50 rounded-3xl border border-red-100 flex flex-col items-center gap-4">
                <AlertCircle className="w-12 h-12 text-destructive" />
                <div>
                  <h3 className="text-lg font-black text-destructive uppercase">Colis non trouvé</h3>
                  <p className="text-sm text-destructive/80 font-medium">Vérifiez la saisie ou contactez votre expéditeur.</p>
                </div>
              </div>
            )}

            {result && result !== 'not_found' && (
              <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b pb-8">
                  <div>
                    <div className="text-[10px] text-muted-foreground mb-1 font-black uppercase tracking-widest">Référence Officielle</div>
                    <div className="text-4xl font-black font-mono tracking-tighter text-primary">{result.trackingNumber}</div>
                  </div>
                  <Badge className={cn(
                    "px-6 py-2 text-sm font-black uppercase tracking-widest rounded-full border-none shadow-xl",
                    result.status === 'LIVRE' ? "bg-green-600" : "bg-orange-500"
                  )}>
                    {result.status}
                  </Badge>
                </div>

                {/* Tracking Progress */}
                <div className="relative pt-10 pb-4">
                  <div className="absolute top-10 left-0 w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-1000 ease-out" 
                      style={{ width: `${(steps.findIndex(s => s.status === result.status) + 1) * 25}%` }}
                    />
                  </div>
                  <div className="relative flex justify-between">
                    {steps.map((step, idx) => {
                      const isCompleted = steps.findIndex(s => s.status === result.status) >= idx;
                      return (
                        <div key={step.label} className="flex flex-col items-center gap-4">
                          <div className={cn(
                            "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 z-10 shadow-lg",
                            isCompleted ? "bg-primary text-white scale-110" : "bg-white text-muted-foreground border-2 border-muted"
                          )}>
                            <step.icon className="w-6 h-6" />
                          </div>
                          <span className={cn(
                            "text-[10px] font-black uppercase tracking-widest",
                            isCompleted ? "text-primary" : "text-muted-foreground"
                          )}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8">
                  <div className="p-6 bg-muted/30 rounded-3xl space-y-3">
                    <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5" /> Destination
                    </div>
                    <div className="text-lg font-black uppercase tracking-tighter leading-tight">{result.destination}</div>
                  </div>
                  <div className="p-6 bg-muted/30 rounded-3xl space-y-3">
                    <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest flex items-center gap-2">
                      <History className="w-3.5 h-3.5" /> Dernier Scan
                    </div>
                    <div className="text-lg font-black uppercase tracking-tighter leading-tight">
                      {new Date(result.updatedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                <div className="p-6 border-2 border-dashed rounded-3xl text-center">
                  <p className="text-[11px] font-bold text-muted-foreground leading-relaxed italic">
                    "SecureParcel garantit l'intégrité de vos colis à chaque étape. 
                    Toute anomalie physique doit être signalée immédiatement à nos agents."
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-center text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em] opacity-40">
          Support Prioritaire 24/7 : 0800-SECURE-PARCEL
        </div>
      </div>
    </div>
  );
}
