"use client"

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Package, LayoutDashboard, Truck, UserCircle, LogOut, ShieldCheck, History, Search, QrCode, Boxes, Plus, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { UserRole } from '@/lib/types';
import { useAuth } from '@/context/AuthContext';

interface NavbarProps {
  role: UserRole;
  userName: string;
}

export function Navbar({ role, userName }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/dashboard/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const adminLinks = [
    { href: '/dashboard/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/dashboard/admin/parcels', label: 'Flux Colis', icon: Boxes },
    { href: '/dashboard/admin/scan', label: 'Validation', icon: QrCode },
    { href: '/dashboard/admin/manifests', label: 'Douane', icon: FileText },
    { href: '/dashboard/admin/users', label: 'Équipes', icon: UserCircle },
  ];

  const operatorLinks = [
    { href: '/dashboard/operator', label: 'Accueil', icon: LayoutDashboard },
    { href: '/dashboard/admin/parcels', label: 'Flux Colis', icon: Boxes },
    { href: '/dashboard/admin/scan', label: 'Validations', icon: QrCode },
  ];

  const agentLinks = [
    { href: '/dashboard/agent', label: 'Magasin', icon: Package },
    { href: '/dashboard/agent/create', label: 'Nouveau', icon: Plus },
    { href: '/dashboard/agent/commissions', label: 'Gains', icon: ShieldCheck },
  ];

  const livreurLinks = [
    { href: '/dashboard/livreur', label: 'Tournée', icon: Truck },
    { href: '/dashboard/livreur/history', label: 'Historique', icon: History },
  ];

  const getLinks = () => {
    switch(role) {
      case 'ADMIN': return adminLinks;
      case 'OPERATOR': return operatorLinks;
      case 'AGENT': return agentLinks;
      case 'LIVREUR': return livreurLinks;
      default: return [];
    }
  };

  const links = getLinks();

  return (
    <>
      <nav className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-md shadow-sm hidden md:block">
        <div className="container mx-auto px-4 flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/" className="flex items-center gap-2 font-bold text-primary"><ShieldCheck className="w-7 h-7" /><span className="font-headline tracking-tighter text-2xl">SecureParcel</span></Link>
            <div className="flex ml-8 space-x-1">
              {links.map((link) => (
                <Link key={link.href} href={link.href}><Button variant="ghost" size="sm" className={cn("flex items-center gap-2 text-[10px] font-black uppercase px-4 h-10 rounded-full transition-all", pathname === link.href ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "hover:bg-muted")}><link.icon className="w-3.5 h-3.5" />{link.label}</Button></Link>
              ))}
            </div>
          </div>
          <div className="flex-1 max-w-md"><form onSubmit={handleSearch} className="relative"><Search className="absolute left-4 top-3 h-4 w-4 text-muted-foreground" /><Input type="search" placeholder="Rechercher tracking..." className="pl-12 bg-muted/30 border-none h-10 rounded-2xl" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></form></div>
          <div className="flex items-center gap-4 shrink-0"><div className="flex flex-col items-end"><span className="text-xs font-black uppercase">{userName}</span><span className="text-[8px] text-white font-black uppercase bg-primary px-2 py-0.5 rounded-full mt-1">{role}</span></div><Button onClick={handleLogout} variant="outline" size="icon" className="rounded-2xl h-10 w-10 border-2 hover:bg-destructive hover:text-white"><LogOut className="w-4 h-4" /></Button></div>
        </div>
      </nav>

      <div className="md:hidden sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b px-4 py-3 flex items-center justify-between"><Link href="/" className="flex items-center gap-2 font-bold text-primary"><ShieldCheck className="w-6 h-6" /><span className="font-headline tracking-tighter text-lg">SecureParcel</span></Link><div className="flex items-center gap-2"><span className="text-[10px] font-black uppercase bg-primary/10 text-primary px-2 py-1 rounded-md">{role}</span><Button onClick={handleLogout} variant="ghost" size="icon" className="h-8 w-8"><LogOut className="w-4 h-4" /></Button></div></div>
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-lg border-t pb-safe h-16"><div className="flex justify-around items-center h-full">{links.map((link) => (<Link key={link.href} href={link.href} className="flex flex-col items-center justify-center flex-1 h-full gap-1"><div className={cn("p-2 rounded-xl transition-all", pathname === link.href ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground")}><link.icon className="w-5 h-5" /></div><span className={cn("text-[9px] font-black uppercase tracking-tighter", pathname === link.href ? "text-primary" : "text-muted-foreground")}>{link.label}</span></Link>))}</div></div>
      <div className="md:hidden h-20" />
    </>
  );
}