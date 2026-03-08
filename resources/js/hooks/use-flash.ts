import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';

export function useFlash(): void {
    const { flash } = usePage().props;

    // We intentionally track the entire flash object rather than just the
    // message text. Inertia sometimes returns the same string on subsequent
    // requests (e.g. “Portal expiry updated.”), which meant the dependency
    // array would not change and the effect would not run again. The result was
    // that users would only ever see the toast once per page load until they
    // refreshed. Using the object ensures a new reference triggers a toast even
    // if the text is identical.
    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash]);
}
