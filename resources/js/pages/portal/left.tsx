import { Head } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';

export default function PortalLeft() {
    return (
        <>
            <Head title="Portal — Session Ended" />
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="flex max-w-sm flex-col items-center gap-4 text-center">
                    <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                        <CheckCircle2 className="size-7 text-muted-foreground" />
                    </div>
                    <div className="flex flex-col gap-1">
                        <h1 className="text-lg font-semibold">You have left the portal</h1>
                        <p className="text-sm text-muted-foreground">
                            Your session has ended. Use your portal link to access the portal again.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
