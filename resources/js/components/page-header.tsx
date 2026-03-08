import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = {
    backHref: string;
    title: string;
    badge?: ReactNode;
    subtitle?: string;
    meta?: ReactNode;
    actions?: ReactNode;
};

export function PageHeader({ backHref, title, badge, subtitle, meta, actions }: Props) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
                <a
                    href={backHref}
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors hover:bg-muted"
                >
                    <ArrowLeft className="size-4" />
                </a>
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <h1 className="text-lg font-semibold">{title}</h1>
                        {badge}
                    </div>
                    {subtitle && (
                        <p className="text-sm text-muted-foreground">{subtitle}</p>
                    )}
                    {meta}
                </div>
            </div>
            {actions && <div className="shrink-0">{actions}</div>}
        </div>
    );
}
