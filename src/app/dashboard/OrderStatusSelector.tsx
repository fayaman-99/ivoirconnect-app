
"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import type { OrderStatus } from "@/types";

export const statusConfig: Record<OrderStatus, { label: string; icon: React.FC<{className?: string}>; color: string }> = {
  "En attente": { label: "En attente", icon: Clock, color: "text-amber-600" },
  "Validée": { label: "Validée", icon: CheckCircle, color: "text-green-600" },
  "Annulé": { label: "Annulé", icon: XCircle, color: "text-red-600" },
};

type OrderStatusSelectorProps = {
    orderId: string;
    currentStatus: OrderStatus;
    onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
};

export function OrderStatusSelector({ orderId, currentStatus, onStatusChange }: OrderStatusSelectorProps) {
    return (
        <Select value={currentStatus} onValueChange={(newStatus: OrderStatus) => onStatusChange(orderId, newStatus)}>
            <SelectTrigger className={cn("w-36 text-sm h-9", statusConfig[currentStatus]?.color)}>
                <SelectValue placeholder="Changer le statut" />
            </SelectTrigger>
            <SelectContent>
                {Object.keys(statusConfig).map(statusKey => {
                const statusInfo = statusConfig[statusKey as OrderStatus];
                const Icon = statusInfo.icon;
                return (
                    <SelectItem key={statusKey} value={statusKey} className={statusInfo.color}>
                        <div className="flex items-center gap-2">
                           <Icon className="h-4 w-4" />
                           <span>{statusInfo.label}</span>
                        </div>
                    </SelectItem>
                );
                })}
            </SelectContent>
        </Select>
    );
}

    