import { Head } from '@inertiajs/react';
import { BookOpen, FileText, Clock, HelpCircle, Lightbulb, Rocket } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';

const articles = [
    {
        icon: Rocket,
        title: 'Getting Started',
        description: 'Set up your workspace, invite your team, and enable tools.',
    },
    {
        icon: FileText,
        title: 'Project Management',
        description: 'Create projects, manage tasks, assign team members, and track progress.',
    },
    {
        icon: Clock,
        title: 'Time Tracking',
        description: 'Log billable hours, manage timesheets, and mark entries as invoiced.',
    },
    {
        icon: Lightbulb,
        title: 'Client Portal',
        description: 'Share progress with your client via a secure portal link.',
    },
    {
        icon: HelpCircle,
        title: 'Workspace & Tools',
        description: 'Enable and configure tools per workspace, manage members and roles.',
    },
];

export default function KnowledgeBase() {
    return (
        <AppLayout>
            <Head title="Knowledge Base" />

            <div className="px-6 py-8 max-w-4xl mx-auto space-y-8">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <BookOpen className="size-6 text-primary" />
                        <h1 className="text-2xl font-semibold">Knowledge Base</h1>
                    </div>
                    <p className="text-muted-foreground text-sm">
                        Guides and documentation to help you get the most out of the platform.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    {articles.map((article) => (
                        <div
                            key={article.title}
                            className="rounded-xl border border-sidebar-border/70 bg-muted/30 p-5 space-y-2"
                        >
                            <div className="flex items-center gap-2.5">
                                <article.icon className="size-4 text-primary shrink-0" />
                                <span className="font-medium text-sm">{article.title}</span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                {article.description}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="rounded-xl border border-sidebar-border/70 bg-muted/20 p-5 flex items-start gap-4">
                    <HelpCircle className="size-5 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="space-y-1">
                        <p className="text-sm font-medium">Still need help?</p>
                        <p className="text-xs text-muted-foreground">
                            Contact us at{' '}
                            <a href="mailto:support@xnr.com" className="text-primary underline underline-offset-2">
                                support@xnr.com
                            </a>{' '}
                            and we'll get back to you as soon as possible.
                        </p>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
