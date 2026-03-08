import { Head } from '@inertiajs/react';
import { Lock } from 'lucide-react';

export default function PortalExpired() {
    return (
        <>
            <Head title="Portal Link Expired" />
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="flex max-w-sm flex-col items-center gap-4 text-center">
                    <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                        <Lock className="size-7 text-muted-foreground" />
                    </div>
                    <div className="flex flex-col gap-1">
                        <h1 className="text-lg font-semibold">Portal Link Expired</h1>
                        <p className="text-sm text-muted-foreground">
                            This portal link has expired and can no longer be used. Please contact your workspace administrator for a new link.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
