"use client"

import { Parcel, ParcelStatus } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, Truck, CheckCircle, Clock, MapPin, QrCode, Globe, ArrowRightLeft, Boxes } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ParcelCardProps {
  parcel: Parcel;
  onAction?: (id: string) => void;
  actionLabel?: string;
}

export function ParcelCard({ parcel, onAction, actionLabel }: ParcelCardProps) {
  const getStatusConfig = (status: ParcelStatus) => {
    switch (status) {
      case 'EN_ATTENTE': return { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock, label: 'En attente' };
      case 'RECUPERE': return { color: 'bg-blue-100 text-blue-800 border-blue-200', icon: Truck, label: 'Récupéré' };
      case 'EN_TRANSIT': return { color: 'bg-indigo-100 text-indigo-800 border-indigo-200', icon: Truck, label: 'En transit' };
      case 'LIVRE': return { color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle, label: 'Livré' };
      case 'ANNULE': return { color: 'bg-red-100 text-red-800 border-red-200', icon: CheckCircle, label: 'Annulé' };
    }
  };

  const statusCfg = getStatusConfig(parcel.status);
  const StatusIcon = statusCfg.icon;

  return (
    <Card className={cn(
      "overflow-hidden transition-all hover:shadow-md border-l-4",
      parcel.direction === 'ENTRANT' ? "border-l-blue-600" : (parcel.isUrgent ? "border-l-destructive" : "border-l-primary")
    )}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <CardTitle className="text-lg font-bold font-headline">{parcel.trackingNumber}</CardTitle>
            <Badge variant="outline" className="text-[9px] gap-1">
              {parcel.direction === 'ENTRANT' ? <Globe className="w-3 h-3" /> : <ArrowRightLeft className="w-3 h-3" />}
              {parcel.direction}
            </Badge>
            {parcel.isUrgent && (
              <Badge variant="destructive" className="h-5 px-1.5 text-[10px] animate-pulse">URGENT</Badge>
            )}
          </div>
          <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-1 font-bold uppercase tracking-widest">
            <Boxes className="w-3 h-3 text-primary" /> {parcel.category}
          </div>
        </div>
        <Badge variant="outline" className={cn("px-2 py-0.5 font-medium border uppercase text-[10px] shrink-0", statusCfg.color)}>
          <StatusIcon className="w-3 h-3 mr-1" />
          {statusCfg.label}
        </Badge>
      </CardHeader>
      
      <CardContent className="space-y-4 pt-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="text-[10px] text-muted-foreground flex items-center gap-1 uppercase font-bold">Expéditeur</div>
            <div className="text-xs font-semibold truncate">{parcel.senderName}</div>
          </div>
          <div className="space-y-1">
            <div className="text-[10px] text-muted-foreground flex items-center gap-1 uppercase font-bold">Destinataire</div>
            <div className="text-xs font-semibold truncate">{parcel.receiverName}</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[10px] text-muted-foreground flex items-center gap-1 uppercase font-bold">Destination</div>
          <div className="text-xs truncate">{parcel.destination}</div>
        </div>

        <div className="flex justify-between items-center pt-2 border-t">
          <div className="text-[10px] text-muted-foreground">
            Magasin: <span className="font-medium text-foreground">{parcel.agentName}</span>
          </div>
          <div className="text-base font-black text-primary">
            {parcel.price.toFixed(2)} €
          </div>
        </div>
      </CardContent>

      <CardFooter className="bg-muted/30 p-3 flex gap-2">
        <Button variant="outline" size="sm" className="flex-1 h-8 text-[10px] gap-1">
          <QrCode className="w-3 h-3" /> Détails
        </Button>
        {onAction && actionLabel && (
          <Button 
            onClick={() => onAction(parcel.id)} 
            size="sm" 
            className={cn("flex-1 h-8 text-[10px] gap-1", (parcel.status === 'LIVRE' || parcel.status === 'RECUPERE') ? "bg-green-600" : "bg-accent")}
          >
            {actionLabel}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
