/**
 * TabGenerator — entry point for the tab generator.
 *
 * How it works:
 *   1. Backend (ResourceDefinition::tabs()) returns [{ key, label, icon?, badge? }]
 *   2. This component renders the tab nav and exposes the active tab key via render prop
 *   3. The parent (FormGenerator or show pages) decides what to render per tab
 *
 * Nothing is hardcoded. Add a tab on the backend → it appears in the nav.
 */

import { useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { TabDefinition } from '@/types';

export type TabGeneratorProps = {
    tabs: TabDefinition[];
    /** Render prop — parent decides what renders inside each tab */
    children: (activeTab: string) => ReactNode;
    defaultTab?: string;
};

export function TabGenerator({ tabs, children, defaultTab }: TabGeneratorProps) {
    const [activeTab, setActiveTab] = useState(defaultTab ?? tabs[0]?.key ?? '');

    if (tabs.length === 0) {
        return <>{children('')}</>;
    }

    return (
        <div className="space-y-6">
            {/* Tab navigation — driven entirely by backend config */}
            <div className="border-b">
                <nav className="-mb-px flex gap-4" aria-label="Tabs">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={cn(
                                'inline-flex items-center gap-2 border-b-2 px-1 py-3 text-sm font-medium transition-colors',
                                activeTab === tab.key
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:border-muted-foreground/30 hover:text-foreground',
                            )}
                        >
                            {tab.label}
                            {tab.badge !== undefined && tab.badge !== null && (
                                <Badge variant="secondary" className="text-xs">
                                    {tab.badge}
                                </Badge>
                            )}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Tab content — parent renders whatever belongs in the active tab */}
            <div>{children(activeTab)}</div>
        </div>
    );
}
