import { Head, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { NetworkAnimationMock } from '@/components/animation-mock/network-animation-mock';
import { Button } from '@/components/ui/button';
import DashboardMock from './index/dashboard-mock';

const CURRENT_YEAR = new Date().getFullYear();

interface IndexProps {
    canRegister?: boolean;
    canonicalUrl?: string;
    loginUrl?: string;
    registerUrl?: string | null;
    dashboardUrl?: string;
}

export default function Index({ canRegister = true, canonicalUrl = '', loginUrl = '', registerUrl = null, dashboardUrl = '' }: IndexProps) {
    const { auth } = usePage().props;
    const [dimensions, setDimensions] = useState(() => ({
        width: typeof window !== 'undefined' ? window.innerWidth : 1920,
        height: typeof window !== 'undefined' ? window.innerHeight : 1080,
    }));
    const resizeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => {
        function handleResize() {
            if (resizeTimer.current) clearTimeout(resizeTimer.current);
            resizeTimer.current = setTimeout(() => {
                setDimensions({ width: window.innerWidth, height: window.innerHeight });
            }, 150);
        }
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
            if (resizeTimer.current) clearTimeout(resizeTimer.current);
        };
    }, []);

    return (
        <>
            <Head>
                <title>XNR Platform – AI-Powered Project & Team Management</title>
                <meta name="description" content="XNR Platform is an AI-powered workspace for project management, team collaboration, and business automation. Capture knowledge, automate tasks, and keep your business moving 24/7." />
                <meta name="keywords" content="AI project management, team collaboration, business automation, workspace, knowledge management, xnr platform" />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
                <meta property="og:title" content="XNR Platform – AI-Powered Project & Team Management" />
                <meta property="og:description" content="XNR Platform is an AI-powered workspace for project management, team collaboration, and business automation." />
                <meta property="og:type" content="website" />
                {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content="XNR Platform – AI-Powered Project & Team Management" />
                <meta name="twitter:description" content="XNR Platform is an AI-powered workspace for project management, team collaboration, and business automation." />
            </Head>
            <div className="flex min-h-screen flex-col items-center bg-[#181825] p-0 text-[#fff] relative">
                {/* Main background animation, not fixed overlay */}
                <div className="absolute inset-0 z-0 pointer-events-none select-none">
                        <NetworkAnimationMock
                            width={dimensions.width * 2.2}
                            height={dimensions.height * 2.2}
                            hub={{
                                cx: (dimensions.width * 2.2) / 2,
                                cy: (dimensions.height * 2.2) / 2 - (dimensions.height * 0.18),
                                r: Math.min(dimensions.width, dimensions.height) * 0.45,
                                line1: ' ',
                                activeCount: 0,
                            }}
                            nodes={[]}
                            nodeR={0}
                            idPrefix="index-page-bg"
                            svgClassName="h-[600px] w-full !border-none !rounded-none"
                            active={false}
                            processing={false}
                        />
                </div>
                <header className="w-full flex items-center justify-between px-8 py-6">
                    <div className="flex items-center gap-2 min-w-[120px]">
                        <span className="text-2xl font-bold tracking-tight">xnr</span>
                    </div>
                    <nav className="flex-1 flex justify-center">
                        <ul className="flex gap-6 text-base font-medium">
                            <li><a href="#" className="hover:underline">Tools</a></li>
                            <li><a href="#" className="hover:underline">AI</a></li>
                            <li><a href="#" className="hover:underline">Solutions</a></li>
                            <li><a href="#" className="hover:underline">Resources</a></li>
                            <li><a href="#" className="hover:underline">Pricing</a></li>
                            <li><a href="#" className="hover:underline">Request a demo</a></li>
                        </ul>
                    </nav>
                    <div className="flex items-center gap-4 min-w-[180px] justify-end z-[50] relative">
                        {auth?.user ? (
                            <Button asChild variant="default" size="default">
                                <a href={dashboardUrl}>Dashboard</a>
                            </Button>
                        ) : (
                            <>
                                <Button asChild variant="outline" size="default">
                                    <a href={loginUrl}>Log in</a>
                                </Button>
                                {canRegister && registerUrl && (
                                    <Button asChild variant="default" size="default">
                                        <a href={registerUrl}>Get started</a>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </header>
                <main className="flex flex-col items-center w-full flex-1 justify-center text-center px-4">
                    <div className="relative z-20 w-full flex flex-col items-center">
                        <h1 className="text-5xl font-extrabold mb-4 mt-12 tracking-tight">All-in-One AI Workspace</h1>
                        <p className="mb-8 text-xl max-w-2xl mx-auto text-[#b3b3c6]">
                            XNR agents keep your business moving 24/7—capturing knowledge, automating tasks, and powering every workflow.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
                            {canRegister && registerUrl && (
                                <Button asChild size="lg">
                                    <a href={registerUrl}>Start for free</a>
                                </Button>
                            )}
                            <Button asChild variant="outline" size="lg">
                                <a href={loginUrl}>Request a demo</a>
                            </Button>
                        </div>
                    </div>
                    <div className="w-full max-w-5xl bg-[#23233a] rounded-xl shadow p-0 flex items-center justify-center overflow-hidden relative">
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
                            <NetworkAnimationMock
                                width={1200}
                                height={1200}
                                hub={{
                                    cx: 600,
                                    cy: 600,
                                    r: 220,
                                    line1: 'XNR',
                                    line2: 'AI',
                                    counter: '',
                                    activeCount: 0,
                                }}
                                nodes={[]}
                                nodeR={0}
                                idPrefix="index-bg"
                                active={false}
                                processing={false}
                                svgClassName="!border-none !rounded-none"
                            />
                        </div>
                        <div className="w-full aspect-video flex items-center justify-center relative z-10">
                            {/* Render the dashboard mockup dynamically, no navigation or real data */}
                            <div className="w-full h-full scale-90 pointer-events-none select-none">
                                <DashboardMock />
                            </div>
                        </div>
                    </div>
                </main>
                <footer className="w-full flex justify-center items-center py-6 mt-8 text-xs text-[#b3b3c6] border-t border-[#23233a]">
                    <span>XNR Platform &copy; {CURRENT_YEAR} &ndash; AI-powered project management and team collaboration.</span>
                </footer>
            </div>
        </>
    );
}