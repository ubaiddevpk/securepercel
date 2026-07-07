"use client"

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShieldCheck, ArrowLeft, Save, Loader2, User, Phone, MapPin, Euro, AlertTriangle, Package, Scale, Boxes, Printer, QrCode } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { ParcelCategory, Parcel } from '@/lib/types';
import Link from 'next/link';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { RouteGuard } from '@/components/shared/RouteGuard';
import { calculateCommission, calculateParcelPrice, isPriceValid, MINIMUM_PARCEL_PRICE } from '@/lib/pricing';

function CreateParcelContent() {
  const router = useRouter();
  const { profile } = useAuth();
  const { createOutgoingParcel } = useData();
  const [loading, setLoading] = useState(false);
  const [showLabelDialog, setShowLabelDialog] = useState(false);
  const [createdParcel, setCreatedParcel] = useState<Parcel | null>(null);

  const currentUser = profile!;

  const [formData, setFormData] = useState({
    senderName: '',
    senderPhone: '',
    receiverName: '',
    receiverPhone: '',
    destination: '',
    category: 'VETEMENTS' as ParcelCategory,
    weight: '1',
    quantity: '1',
    manualPrice: '',
    notes: '',
    isUrgent: false
  });

  const calculatedPrice = useMemo(() => calculateParcelPrice({
    category: formData.category,
    weight: parseFloat(formData.weight) || 0,
    quantity: parseInt(formData.quantity) || 0,
    isUrgent: formData.isUrgent,
    manualPrice: parseFloat(formData.manualPrice) || 0,
  }), [formData.category, formData.weight, formData.quantity, formData.manualPrice, formData.isUrgent]);

  const commission = useMemo(() => calculateCommission(calculatedPrice, currentUser.commissionRate || 10), [calculatedPrice, currentUser.commissionRate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPriceValid(formData.category, calculatedPrice)) {
      toast({ variant: "destructive", title: "Prix insuffisant", description: `Minimum ${MINIMUM_PARCEL_PRICE.toFixed(2)} € requis (Anti-fraude).` });
      return;
    }

    setLoading(true);
    try {
      const newParcel = await createOutgoingParcel({
        senderName: formData.senderName,
        senderPhone: formData.senderPhone,
        receiverName: formData.receiverName,
        receiverPhone: formData.receiverPhone,
        destination: formData.destination,
        category: formData.category,
        weight: parseFloat(formData.weight) || undefined,
        quantity: parseInt(formData.quantity) || undefined,
        manualPrice: parseFloat(formData.manualPrice) || undefined,
        isUrgent: formData.isUrgent,
        notes: formData.notes,
      });
      setCreatedParcel(newParcel);
      setShowLabelDialog(true);
      toast({ title: "Colis créé avec succès" });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erreur", description: err?.message || "Impossible de créer le colis." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar role="AGENT" userName={currentUser.displayName} />
      <main className="flex-1 container mx-auto max-w-4xl px-4 py-8">
        <Link href="/dashboard/agent" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary mb-6 font-bold text-sm"><ArrowLeft className="w-4 h-4" /> Retour</Link>
        <Card className="shadow-2xl border-none overflow-hidden rounded-3xl">
          <CardHeader className="bg-primary/5 border-b p-8">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="text-3xl font-black uppercase tracking-tighter flex items-center gap-3"><Package className="w-8 h-8 text-primary" /> ENREGISTREMENT</CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest mt-1">Tarif & commission en temps réel</CardDescription>
              </div>
              <div className="bg-white px-8 py-4 rounded-3xl shadow-xl border-2 border-primary/10 text-right">
                <div className="text-[10px] font-black text-muted-foreground uppercase">À Encaisser</div>
                <div className="text-4xl font-black text-primary">{calculatedPrice.toFixed(2)} €</div>
              </div>
            </div>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="p-8 space-y-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <Label className="text-xs font-black uppercase tracking-widest text-primary">Expéditeur</Label>
                  <Input id="senderName" value={formData.senderName} onChange={handleChange} placeholder="Nom Complet" className="h-12 rounded-xl" required />
                  <Input id="senderPhone" value={formData.senderPhone} onChange={handleChange} placeholder="Téléphone" className="h-12 rounded-xl" required />
                </div>
                <div className="space-y-4">
                  <Label className="text-xs font-black uppercase tracking-widest text-primary">Destinataire</Label>
                  <Input id="receiverName" value={formData.receiverName} onChange={handleChange} placeholder="Nom Complet" className="h-12 rounded-xl" required />
                  <Input id="receiverPhone" value={formData.receiverPhone} onChange={handleChange} placeholder="Téléphone" className="h-12 rounded-xl" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-primary">Destination Finale</Label>
                <Input id="destination" value={formData.destination} onChange={handleChange} placeholder="Ville, Quartier..." className="h-12 rounded-xl" required />
              </div>
              <div className="p-8 bg-muted/30 rounded-3xl border-2 border-dashed space-y-6">
                <div className="grid md:grid-cols-2 gap-8 items-start">
                  <div className="space-y-4">
                    <Label className="text-xs font-black uppercase">Catégorie</Label>
                    <Select value={formData.category} onValueChange={(v: any) => setFormData({...formData, category: v})}><SelectTrigger className="h-14 rounded-2xl bg-white text-lg font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="VETEMENTS">Vêtements (Kilos)</SelectItem><SelectItem value="TELEPHONE">Téléphone (Unité)</SelectItem><SelectItem value="MEDICAMENT">Médicaments (Boîtes)</SelectItem><SelectItem value="AUTRE">Autre (Saisie manuelle)</SelectItem></SelectContent></Select>
                    <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border"><Switch checked={formData.isUrgent} onCheckedChange={(v) => setFormData({...formData, isUrgent: v})} /><Label className="font-black text-[10px] uppercase text-orange-600">Colis Urgent (+ Frais)</Label></div>
                  </div>
                  <div className="space-y-4">
                    {formData.category === 'VETEMENTS' && (
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-muted-foreground">Poids estimé (KG)</Label><Input type="number" step="0.1" value={formData.weight} onChange={(e) => setFormData({...formData, weight: e.target.value})} className="h-14 rounded-2xl bg-white text-xl font-bold" required /></div>
                    )}
                    {formData.category === 'MEDICAMENT' && (
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-muted-foreground">Nombre de boîtes</Label><Input type="number" value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: e.target.value})} className="h-14 rounded-2xl bg-white text-xl font-bold" required /></div>
                    )}
                    {formData.category === 'TELEPHONE' && (
                      <div className="p-6 bg-blue-50 border border-blue-100 rounded-2xl flex justify-between items-center"><span className="font-bold text-blue-800">Forfait Téléphone</span><span className="text-2xl font-black text-blue-600">35.00 €</span></div>
                    )}
                    {formData.category === 'AUTRE' && (
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-muted-foreground">Prix Manuel (€)</Label><Input type="number" step="0.01" value={formData.manualPrice} onChange={(e) => setFormData({...formData, manualPrice: e.target.value})} className="h-14 rounded-2xl bg-white text-xl font-bold" placeholder="Min 20.00 €" required /></div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-muted/10 p-8 flex flex-col sm:flex-row justify-between items-center gap-6">
              <div className="flex items-start gap-3 max-w-xs text-[10px] font-medium text-muted-foreground italic leading-relaxed"><ShieldCheck className="w-8 h-8 text-green-600 shrink-0" /> Certification de l'agent requise. Tarif min. 20€ appliqué pour sécuriser le transport (hors médicaments).</div>
              <Button type="submit" className="w-full sm:w-auto h-16 px-12 rounded-2xl font-black uppercase tracking-widest bg-accent shadow-xl shadow-accent/20" disabled={loading}>{loading ? <Loader2 className="animate-spin w-6 h-6" /> : "Générer Tracking"}</Button>
            </CardFooter>
          </form>
        </Card>

        <Dialog open={showLabelDialog} onOpenChange={setShowLabelDialog}>
          <DialogContent className="max-w-md p-0 overflow-hidden rounded-3xl">
            <div className="bg-primary p-6 text-white flex justify-between items-center"><div className="flex items-center gap-2"><Package className="w-6 h-6" /><h3 className="font-black uppercase tracking-tighter">Étiquette de Transport</h3></div><Badge variant="secondary" className="bg-white/20 text-white border-none">PRÊT</Badge></div>
            <div className="p-8 bg-white border-b"><div className="border-4 border-black p-4 space-y-6"><div className="flex justify-between border-b-4 border-black pb-4"><div className="space-y-1"><div className="text-[8px] font-black uppercase">Tracking</div><div className="text-3xl font-black font-mono tracking-tighter">{createdParcel?.trackingNumber}</div></div><QrCode className="w-16 h-16" /></div><div className="grid grid-cols-2 gap-4"><div className="text-[8px] font-black uppercase">EXP: {createdParcel?.senderName}</div><div className="text-[8px] font-black uppercase text-right">DEST: {createdParcel?.receiverName}</div></div><div className="text-[8px] font-black uppercase">DESTINATION: {createdParcel?.destination}</div></div></div>
            <DialogFooter className="p-6 bg-muted/30 flex gap-4"><Button variant="outline" className="flex-1 h-12 rounded-xl" onClick={() => router.push('/dashboard/agent')}>Fermer</Button><Button className="flex-1 h-12 rounded-xl font-black" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" /> Imprimer</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

export default function CreateParcel() {
  return (
    <RouteGuard allow={['AGENT']}>
      <CreateParcelContent />
    </RouteGuard>
  );
}