"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import FilterContent from "./FilterContent";
import { Filter } from "lucide-react";
import type { FiltroValores, FiltrosAtivos } from "@/types";

interface FilterPanelProps {
  filtros: FiltrosAtivos;
  onFilterChange: (filtros: FiltrosAtivos) => void;
  filtroValores: Record<string, FiltroValores[]>;
}

export default function FilterPanel({
  filtros,
  onFilterChange,
  filtroValores,
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  const hasActiveFilters = Object.values(filtros).some(
    (v) => v !== undefined && v !== "todos"
  );

  return (
    <>
      {/* Desktop: Card fixo na lateral */}
      <div className="hidden lg:block w-72 shrink-0">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <FilterContent
              filtros={filtros}
              onFilterChange={onFilterChange}
              filtroValores={filtroValores}
            />
          </CardContent>
        </Card>
      </div>

      {/* Mobile: Sheet */}
      <div className="lg:hidden">
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger
            render={
              <Button variant="outline" size="sm" className="gap-2">
                <Filter className="w-4 h-4" />
                Filtros
                {hasActiveFilters && (
                  <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">
                    {
                      Object.values(filtros).filter(
                        (v) => v !== undefined && v !== "todos"
                      ).length
                    }
                  </Badge>
                )}
              </Button>
            }
          />
          <SheetContent side="left" className="w-80">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Filter className="w-4 h-4" />
                Filtros
              </SheetTitle>
            </SheetHeader>
            <ScrollArea className="h-[calc(100vh-8rem)] mt-4">
              <FilterContent
                filtros={filtros}
                onFilterChange={onFilterChange}
                filtroValores={filtroValores}
              />
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
