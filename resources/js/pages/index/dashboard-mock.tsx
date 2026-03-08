/**
 * DashboardMock — a fully static, self-contained visual mockup of the dashboard.
 * It does not import or depend on any real app layout, auth context, or shared components.
 * Safe to render on unauthenticated pages (e.g. the landing page preview).
 */
export default function DashboardMock() {
    const navItems = [
        { label: 'Dashboard', active: true },
        { label: 'Projects', active: false },
        { label: 'Tasks', active: false },
        { label: 'Time Tracking', active: false },
        { label: 'Clients', active: false },
        { label: 'Settings', active: false },
    ];

    return (
        <div className="flex h-full w-full overflow-hidden rounded-xl bg-[#1e1e2e] text-[#cdd6f4] text-xs">
            {/* Sidebar */}
            <aside className="flex w-44 shrink-0 flex-col border-r border-[#313244] bg-[#181825] px-3 py-4 gap-1">
                <div className="mb-3 px-2 text-[10px] font-bold uppercase tracking-widest text-[#6c7086]">xnr</div>
                {navItems.map((item) => (
                    <div
                        key={item.label}
                        className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                            item.active
                                ? 'bg-[#313244] text-[#cdd6f4]'
                                : 'text-[#6c7086]'
                        }`}
                    >
                        {item.label}
                    </div>
                ))}
                <div className="mt-auto pt-3 border-t border-[#313244]">
                    <div className="flex items-center gap-2 px-2 py-1">
                        <div className="size-6 rounded-full bg-[#313244] shrink-0" />
                        <div className="flex flex-col gap-0.5 overflow-hidden">
                            <span className="truncate text-[10px] font-medium text-[#cdd6f4]">John Doe</span>
                            <span className="truncate text-[9px] text-[#6c7086]">john@example.com</span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main content */}
            <div className="flex flex-1 flex-col overflow-hidden">
                {/* Header */}
                <header className="flex h-10 shrink-0 items-center justify-between border-b border-[#313244] px-4">
                    <div className="flex items-center gap-1 text-[10px] text-[#6c7086]">
                        <span>Dashboard</span>
                    </div>
                    <div className="size-6 rounded-full bg-[#313244]" />
                </header>

                {/* Content area */}
                <main className="flex flex-1 flex-col gap-3 overflow-auto p-4">
                    <div className="grid grid-cols-3 gap-3">
                        {[0, 1, 2].map((i) => (
                            <div
                                key={i}
                                className="aspect-video rounded-lg border border-[#313244] bg-[#181825]"
                            />
                        ))}
                    </div>
                    <div className="flex-1 rounded-lg border border-[#313244] bg-[#181825] min-h-[120px]" />
                </main>
            </div>
        </div>
    );
}

