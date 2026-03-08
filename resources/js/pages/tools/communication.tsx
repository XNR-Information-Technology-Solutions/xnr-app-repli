import { MessageSquare } from 'lucide-react';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import ToolLayout from '@/layouts/tool-layout';
import type { TabDefinition } from '@/types';

type Props = { tabs: TabDefinition[]; readOnly?: boolean };

export default function Communication({ tabs }: Props) {
    return (
        <ToolLayout
            title="Communication"
            description="Team and client communication — messages, announcements, and updates."
            icon={<MessageSquare className="size-6" />}
            tabs={tabs}
        >
            {(active) =>
                active === 'overview' ? (
                    <div className="flex flex-col gap-4">
                        <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                            {[0, 1, 2].map((i) => (
                                <div
                                    key={i}
                                    className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border"
                                >
                                    <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                                </div>
                            ))}
                        </div>
                        <div className="relative min-h-[40vh] flex-1 overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                            <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                        </div>
                    </div>
                ) : (
                    <div className="relative min-h-[60vh] overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                )
            }
        </ToolLayout>
    );
}
