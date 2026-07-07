import Link from 'next/link';
import { ShieldCheck, Truck, Store, UserCog, ArrowRight, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <main className="flex-1">
        <section className="bg-gradient-to-b from-primary/10 to-background py-20 px-4">
          <div className="container mx-auto max-w-6xl text-center">
            <div className="flex justify-center mb-6">
              <div className="bg-white p-4 rounded-3xl shadow-xl">
                <ShieldCheck className="w-16 h-16 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold font-headline mb-6 tracking-tight">
              Gestion de Colis <span className="text-primary">Ultra-Sécurisée</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Plateforme professionnelle pour agents, livreurs et administrateurs. 
              Traçabilité complète, commissions automatiques et anti-fraude intégré.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/login">
                <Button size="lg" className="px-8 py-6 text-lg font-bold gap-2 bg-accent shadow-lg shadow-accent/20">
                  Accéder à la plateforme <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link href="/track">
                <Button variant="outline" size="lg" className="px-8 py-6 text-lg font-bold gap-2">
                  Suivre un colis <Package className="w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-16 font-headline">Nos Solutions Métiers</h2>
            
            <div className="grid md:grid-cols-3 gap-8">
              {/* Agent Card */}
              <div className="p-8 border rounded-2xl bg-muted/20 hover:border-primary/50 transition-colors">
                <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mb-6">
                  <Store className="text-primary w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-4 font-headline">Agents & Magasins</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">• Création de colis instantanée</li>
                  <li className="flex items-start gap-2">• QR Code auto-généré</li>
                  <li className="flex items-start gap-2">• Calcul automatique des commissions</li>
                </ul>
              </div>

              {/* Livreur Card */}
              <div className="p-8 border rounded-2xl bg-muted/20 hover:border-primary/50 transition-colors">
                <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mb-6">
                  <Truck className="text-primary w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-4 font-headline">Livreurs</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">• Scan QR pour validation collecte</li>
                  <li className="flex items-start gap-2">• Historique des livraisons</li>
                  <li className="flex items-start gap-2">• Itinéraires optimisés</li>
                </ul>
              </div>

              {/* Admin Card */}
              <div className="p-8 border rounded-2xl bg-muted/20 hover:border-primary/50 transition-colors">
                <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mb-6">
                  <UserCog className="text-primary w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-4 font-headline">Administrateurs</h3>
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-2">• Dashboard global en temps réel</li>
                  <li className="flex items-start gap-2">• Audit logs immuables</li>
                  <li className="flex items-start gap-2">• Gestion fine des commissions</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-10 border-t bg-muted/10">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          &copy; {new Date().getFullYear()} SecureParcel Logistics. Tous droits réservés. 
          <span className="mx-2">|</span>
          <Link href="/privacy" className="hover:text-primary underline-offset-4 hover:underline">Confidentialité</Link>
          <span className="mx-2">|</span>
          <Link href="/terms" className="hover:text-primary underline-offset-4 hover:underline">Conditions</Link>
        </div>
      </footer>
    </div>
  );
}