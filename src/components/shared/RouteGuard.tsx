"use client"

// Rappel : ceci est une protection CÔTÉ INTERFACE (évite d'afficher la
// mauvaise page, redirige proprement). Elle ne remplace pas la sécurité
// réelle, qui vit exclusivement dans `firestore.rules`. Un utilisateur qui
// contournerait ce composant ne pourrait de toute façon rien lire/écrire
// que ses droits Firestore n'autorisent pas.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/lib/types';
import { Loader2, ShieldAlert } from 'lucide-react';

function dashboardPathFor(role: UserRole) {
  switch (role) {
    case 'ADMIN': return '/dashboard/admin';
    case 'OPERATOR': return '/dashboard/operator';
    case 'AGENT': return '/dashboard/agent';
    case 'LIVREUR': return '/dashboard/livreur';
  }
}

export function RouteGuard({
  allow,
  children,
}: {
  /** Rôles autorisés à voir cette page. */
  allow: UserRole[];
  children: React.ReactNode;
}) {
  const { profile, loading } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!profile) {
      router.replace('/login');
      return;
    }
    if (!allow.includes(profile.role)) {
      router.replace(dashboardPathFor(profile.role));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profile]);

  if (!mounted) {
    return null; // Prevent server-side rendering
  }

  if (loading || !profile || !allow.includes(profile.role)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-muted-foreground">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs font-black uppercase tracking-widest">Vérification de session...</p>
      </div>
    );
  }

  return <>{children}</>;
}

export function AccessDenied() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-muted-foreground">
      <ShieldAlert className="w-10 h-10 text-destructive" />
      <p className="text-sm font-bold">Accès non autorisé.</p>
    </div>
  );
}
