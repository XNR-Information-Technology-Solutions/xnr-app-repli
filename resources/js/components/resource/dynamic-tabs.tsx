import { useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { TabDefinition } from '@/types';

type DynamicTabsProps = {
    tabs: TabDefinition[];
    children: (activeTab: string) => ReactNode;
    defaultTab?: string;
};

export function DynamicTabs({ tabs, children, defaultTab }: DynamicTabsProps) {
    const [activeTab, setActiveTab] = useState(defaultTab ?? tabs[0]?.key ?? '');

    if (tabs.length === 0) {
        return <>{children('')}</>;
    }

    return (
        <div className="space-y-6">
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
                                <Badge variant="secondary" className="ml-1 text-xs">
                                    {tab.badge}
                                </Badge>
                            )}
                        </button>
                    ))}
                </nav>
            </div>
            <div>{children(activeTab)}</div>
        </div>
    );
}
