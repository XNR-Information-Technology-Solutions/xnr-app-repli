/**
 * SidePanelGenerator — config-driven side panel (sheet) wrapper.
 *
 * How it works:
 *   1. Backend (ResourceDefinition::sidePanels()) returns [{ key, title, description?, side?, size? }]
 *   2. Pass a panel definition + a trigger element + children to render.
 *   3. The panel slides in from the configured side with the configured width.
 *
 * Usage:
 *   <SidePanelGenerator panel={panels.find(p => p.key === 'create')} trigger={<Button>New</Button>}>
 *     <FormGenerator ... />
 *   </SidePanelGenerator>
 *
 * Or controlled (open state managed externally):
 *   <SidePanelGenerator panel={panel} open={open} onOpenChange={setOpen}>
 *     ...content...
 *   </SidePanelGenerator>
 */

import { type ReactNode } from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import type { SidePanelDefinition } from '@/types';

const sizeMap: Record<NonNullable<SidePanelDefinition['size']>, string> = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
};

export type SidePanelGeneratorProps = {
    panel: SidePanelDefinition;
    /** Element that opens the panel. Omit when using controlled `open` prop. */
    trigger?: ReactNode;
    children: ReactNode;
    /** Controlled open state. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
};

export function SidePanelGenerator({
    panel,
    trigger,
    children,
    open,
    onOpenChange,
}: SidePanelGeneratorProps) {
    const sizeClass = sizeMap[panel.size ?? 'md'];
    const side = panel.side ?? 'right';

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
            <SheetContent side={side} className={`flex flex-col overflow-y-auto ${sizeClass}`}>
                <SheetHeader>
                    <SheetTitle>{panel.title}</SheetTitle>
                    {panel.description && (
                        <SheetDescription>{panel.description}</SheetDescription>
                    )}
                </SheetHeader>
                <div className="flex flex-col gap-4 px-4 pb-6">{children}</div>
            </SheetContent>
        </Sheet>
    );
}
