"use client"

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShieldCheck, Loader2, AlertCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/lib/types';
import { seedCurrentUser } from '@/lib/seed';

function dashboardPathFor(role: UserRole) {
  switch (role) {
    case 'ADMIN': return '/dashboard/admin';
    case 'OPERATOR': return '/dashboard/operator';
    case 'AGENT': return '/dashboard/agent';
    case 'LIVREUR': return '/dashboard/livreur';
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { profile, loading: authLoading, login, error, needsProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Déjà connecté (ex: retour en arrière du navigateur) : direction directe
  // vers le bon tableau de bord plutôt que de réafficher le formulaire.
  useEffect(() => {
    if (!authLoading && profile) {
      router.replace(dashboardPathFor(profile.role));
    }
  }, [authLoading, profile, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast({ title: "Connexion réussie" });
      // La redirection effective se fait dans le useEffect ci-dessus, une
      // fois que le profil Firestore (et donc le rôle) est chargé.
    } catch (err: any) {
      toast({ variant: "destructive", title: "Connexion impossible", description: err?.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeedProfile = async () => {
    setSeeding(true);
    try {
      const success = await seedCurrentUser();
      if (success) {
        toast({ title: "Profil créé avec succès", description: "Vous allez être redirigé..." });
      } else {
        toast({ variant: "destructive", title: "Erreur", description: "Impossible de créer le profil" });
      }
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-4xl w-full grid md:grid-cols-2 gap-8 items-center">
        <div className="hidden md:block">
          <div className="flex items-center gap-2 mb-8">
            <ShieldCheck className="w-12 h-12 text-primary" />
            <h1 className="text-4xl font-bold tracking-tight">SecureParcel</h1>
          </div>
          <h2 className="text-2xl font-bold mb-4">Sécurité & Traçabilité</h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Une plateforme unique pour gérer vos flux logistiques avec une transparence totale et des processus anti-fraude rigoureux.
          </p>
        </div>

        <Card className="shadow-2xl border-none rounded-3xl">
          <CardHeader>
            <CardTitle className="text-2xl font-black tracking-tighter">Connexion</CardTitle>
            <CardDescription>Accédez à votre espace SecureParcel.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@secureparcel.com"
                  className="h-12 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 rounded-xl"
                  required
                />
              </div>
              {error && (
                <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-xl">
                  <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}
              {needsProfile && (
                <div className="flex flex-col gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold text-amber-800">Profil manquant</p>
                      <p className="text-amber-700">Votre compte Firebase existe mais n'a pas de profil Firestore. Cliquez ci-dessous pour le créer.</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={handleSeedProfile}
                    disabled={seeding}
                    className="w-full h-10 rounded-xl font-bold text-sm bg-amber-600 hover:bg-amber-700"
                  >
                    {seeding ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Créer mon profil admin
                  </Button>
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full h-12 rounded-xl font-black uppercase text-xs tracking-widest" disabled={submitting}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Se connecter"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
