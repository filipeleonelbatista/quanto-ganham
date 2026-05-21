"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Database, BarChart3, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

interface SobreModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SobreModal({ open, onOpenChange }: SobreModalProps) {
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Info className="w-5 h-5 text-primary" />
            {t("sobre.title")}
          </DialogTitle>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-4 top-4"
            >
              <X className="w-4 h-4" />
            </Button>
          </DialogClose>
        </DialogHeader>

        <div className="space-y-6">
          {/* Description */}
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t("sobre.description")}
          </p>

          {/* Data Sources */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              {t("sobre.dataSources")}
            </h3>

            <div className="space-y-3">
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-start gap-3">
                  <BarChart3 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Censo Demográfico 2022</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("sobre.datasource.ibgeCenso")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-start gap-3">
                  <BarChart3 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">PNAD Contínua</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("sobre.datasource.pnad")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Methodology note */}
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
            <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              {t("sobre.dataNote")}
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <DialogClose asChild>
            <Button variant="outline">{t("sobre.close")}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
