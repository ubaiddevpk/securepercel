"use client"

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Navbar } from '@/components/layout/Navbar';
import { UserProfile, UserRole } from '@/lib/types';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent 
} from '@/components/ui/card';
import { 
  Button } from '@/components/ui/button';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { UserPlus, Mail, Store, Truck, ShieldCheck, Loader2, Search, Edit2, ShieldAlert, ClipboardList, KeyRound, Copy } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';

function UsersManagementContent() {
  const { profile } = useAuth();
  const { users, createUserAccount, toggleUserActive } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Form state
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    role: 'AGENT' as UserRole,
    storeName: '',
    commissionRate: '10'
  });

  const filteredUsers = users.filter(user => 
    user.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.storeName && user.storeName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { temporaryPassword } = await createUserAccount({
        displayName: formData.displayName,
        email: formData.email,
        role: formData.role,
        storeName: formData.role === 'AGENT' ? formData.storeName : undefined,
        commissionRate: formData.role === 'AGENT' ? parseFloat(formData.commissionRate) : undefined,
      });
      setGeneratedPassword(temporaryPassword);
      setFormData({ displayName: '', email: '', role: 'AGENT', storeName: '', commissionRate: '10' });
      toast({
        title: "Compte créé avec succès",
        description: `Communiquez le mot de passe temporaire affiché à l'utilisateur.`,
      });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message || "Création impossible." });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (uid: string, active: boolean) => {
    try {
      await toggleUserActive(uid, active);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message });
    }
  };

  if (!mounted) {
    return null; // Prevent server-side rendering
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="ADMIN" userName={profile?.displayName || ''} />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
          <div>
            <h1 className="text-4xl font-black font-headline tracking-tighter">GOUVERNANCE DES ACCÈS</h1>
            <p className="text-muted-foreground uppercase text-xs tracking-widest font-bold mt-1">Administration des rôles, permissions et commissions réseau</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setGeneratedPassword(null); }}>
            <DialogTrigger asChild>
              <Button size="lg" className="gap-3 bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-100 px-8 rounded-xl h-14 font-black">
                <UserPlus className="w-5 h-5" /> CRÉER UN NOUVEL ACTEUR
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[450px] rounded-2xl">
              {generatedPassword ? (
                <div className="space-y-6 py-4">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-black tracking-tighter flex items-center gap-2">
                      <KeyRound className="w-6 h-6 text-indigo-600" /> Compte créé
                    </DialogTitle>
                    <DialogDescription>
                      Communiquez ce mot de passe temporaire à l'utilisateur. Il ne sera plus jamais affiché.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex items-center justify-between gap-3 bg-muted/50 border-2 border-dashed rounded-2xl p-4">
                    <span className="font-mono font-black text-lg tracking-tight">{generatedPassword}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => { navigator.clipboard.writeText(generatedPassword); toast({ title: "Copié" }); }}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <Button className="w-full h-12 rounded-xl font-black uppercase text-xs" onClick={() => { setGeneratedPassword(null); setIsDialogOpen(false); }}>
                    Terminé
                  </Button>
                </div>
              ) : (
              <>
              <DialogHeader>
                <DialogTitle className="text-2xl font-black tracking-tighter">Création de Compte</DialogTitle>
                <DialogDescription>
                  Configurez un nouvel accès sécurisé pour le réseau SecureParcel.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateUser} className="space-y-5 py-4">
                <div className="space-y-2">
                  <Label className="font-bold">Nom & Prénom</Label>
                  <Input 
                    value={formData.displayName} 
                    onChange={(e) => setFormData({...formData, displayName: e.target.value})} 
                    placeholder="Marc Dubois" 
                    className="h-12 rounded-xl"
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold">Adresse Email (Identifiant)</Label>
                  <Input 
                    type="email" 
                    value={formData.email} 
                    onChange={(e) => setFormData({...formData, email: e.target.value})} 
                    placeholder="marc.dubois@secureparcel.com" 
                    className="h-12 rounded-xl"
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold">Type de Profil</Label>
                  <Select 
                    value={formData.role} 
                    onValueChange={(value: UserRole) => setFormData({...formData, role: value})}
                  >
                    <SelectTrigger className="h-12 rounded-xl">
                      <SelectValue placeholder="Choisir un rôle" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AGENT">Agent (Magasin Partenaire)</SelectItem>
                      <SelectItem value="LIVREUR">Livreur (Réseau Mobile)</SelectItem>
                      <SelectItem value="OPERATOR">Opérateur (Hub / Dépôt)</SelectItem>
                      <SelectItem value="ADMIN">Administrateur (Gestion)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.role === 'AGENT' && (
                  <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2">
                    <div className="space-y-2">
                      <Label className="font-bold">Enseigne Magasin</Label>
                      <Input 
                        value={formData.storeName} 
                        onChange={(e) => setFormData({...formData, storeName: e.target.value})} 
                        placeholder="Boutique Sud" 
                        className="h-12 rounded-xl"
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold">Com. (%)</Label>
                      <Input 
                        type="number" 
                        value={formData.commissionRate} 
                        onChange={(e) => setFormData({...formData, commissionRate: e.target.value})} 
                        className="h-12 rounded-xl"
                        required 
                      />
                    </div>
                  </div>
                )}

                <DialogFooter className="pt-6">
                  <Button type="submit" className="w-full h-14 font-black uppercase tracking-widest text-sm" disabled={loading}>
                    {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                    Valider l'Inscription
                  </Button>
                </DialogFooter>
              </form>
              </>
              )}
            </DialogContent>
          </Dialog>
        </div>

        <Card className="shadow-2xl border-none rounded-2xl overflow-hidden">
          <CardHeader className="bg-muted/30 border-b pb-6 pt-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 px-2">
              <div>
                <CardTitle className="text-2xl font-black tracking-tighter">Répertoire des Collaborateurs</CardTitle>
                <CardDescription className="font-medium">Gestion fine des permissions et des taux de commissionnement</CardDescription>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Rechercher un acteur, un mail..." 
                  className="pl-10 h-12 rounded-xl bg-background shadow-inner" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/10 border-b-2">
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Identité Numérique</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Habilitation</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-widest py-4">Affiliation / Contact</TableHead>
                  <TableHead className="text-center font-black uppercase text-[10px] tracking-widest py-4">Taux Comm.</TableHead>
                  <TableHead className="text-center font-black uppercase text-[10px] tracking-widest py-4">Statut</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] tracking-widest py-4">Ancienneté</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.uid} className="hover:bg-muted/20 transition-all border-b last:border-none group">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-black text-foreground text-base tracking-tight">{user.displayName}</span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1 uppercase font-bold">
                          <Mail className="w-3 h-3" /> {user.email}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'ADMIN' ? 'destructive' : 'secondary'} className="gap-1.5 font-black text-[9px] uppercase px-3 py-1 shadow-sm border-none">
                        {user.role === 'ADMIN' && <ShieldCheck className="w-3 h-3" />}
                        {user.role === 'AGENT' && <Store className="w-3 h-3" />}
                        {user.role === 'LIVREUR' && <Truck className="w-3 h-3" />}
                        {user.role === 'OPERATOR' && <ClipboardList className="w-3 h-3" />}
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.storeName ? (
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Store className="w-4 h-4 text-primary" />
                          </div>
                          <span className="text-sm font-black uppercase tracking-tight">{user.storeName}</span>
                        </div>
                      ) : (
                        <Badge variant="outline" className="text-[10px] font-bold text-muted-foreground bg-muted/20 border-none px-3">MOBILE / HUB</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {user.role === 'AGENT' ? (
                        <div className="flex items-center justify-center gap-3">
                          <span className="font-black text-primary text-lg">{user.commissionRate}%</span>
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity bg-primary/5 hover:bg-primary/20">
                            <Edit2 className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground font-bold">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Switch
                          checked={user.active !== false}
                          onCheckedChange={(checked) => handleToggleActive(user.uid, checked)}
                          disabled={user.uid === profile?.uid}
                        />
                        <span className={cn("text-[9px] font-black uppercase", user.active !== false ? "text-green-600" : "text-destructive")}>
                          {user.active !== false ? "Actif" : "Désactivé"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-[10px] text-muted-foreground font-black uppercase tracking-widest">
                      {new Date(user.createdAt).toLocaleDateString('fr-FR')}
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

export default function UsersManagement() {
  return (
    <RouteGuard allow={['ADMIN']}>
      <UsersManagementContent />
    </RouteGuard>
  );
}
