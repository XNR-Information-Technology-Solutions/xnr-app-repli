import {
    BarChart3,
    BookOpen,
    Clock,
    FileText,
    FolderOpen,
    LayoutDashboard,
    MessageSquare,
    Receipt,
    Users,
    type LucideIcon,
    Plug,
    Video,
    Wallet,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
    'bar-chart-3': BarChart3,
    'book-open': BookOpen,
    clock: Clock,
    'file-text': FileText,
    'folder-open': FolderOpen,
    'layout-dashboard': LayoutDashboard,
    'message-square': MessageSquare,
    receipt: Receipt,
    users: Users,
    video: Video,
    wallet: Wallet,
};

export default function ToolIcon({ name, size = 24, color = '#fff' }: { name: string; size?: number; color?: string }) {
    const Icon = iconMap[name] ?? Plug;
    return <Icon size={size} color={color} />;
}
