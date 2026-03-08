/**
 * NetworkAnimationMock— reusable SVG node-graph animation.
 *
 * Usage:
 *   1. Define nodes with cx/cy/label/active/path (SVG path string hub-edge → node-edge).
 *   2. Define hub with cx/cy/r/line1/line2/counter/activeCount.
 *   3. Use computeBezierPath() to auto-generate paths from a hub to a node.
 *
 * The component renders the dot-grid background, ambient glow, counter-rotating
 * rings, hexagonal hub, connection paths, traveling particles, pulse rings,
 * and an optional footer — all in one place.
 */

import { cn } from '@/lib/utils';
import ToolIcon from './tool-icon';

// ─── Color palette ─────────────────────────────────────────────────────────────
export const NET_BLUE         = '#3b82f6';
export const NET_BLUE_BRIGHT  = '#60a5fa';
export const NET_BLUE_FAINT   = 'rgba(59,130,246,0.10)';
export const NET_WHITE        = '#ffffff';
export const NET_WHITE_DIM    = 'rgba(255,255,255,0.45)';

// ─── Utility: pointy-top hexagon points ────────────────────────────────────────
export function hexPoints(cx: number, cy: number, r: number): string {
    return Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
}

// Removed duplicate export. Only export the function once as a named export.

// ─── Utility: auto-compute a curved bezier path from hub edge → node edge ──────
export function computeBezierPath(
    hubCx: number,
    hubCy: number,
    hubR: number,
    nodeR: number,
    nx: number,
    ny: number,
    curvature = 20,
): string {
    const dx = nx - hubCx;
    const dy = ny - hubCy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const ux = dx / dist;
    const uy = dy / dist;
    const sx = hubCx + hubR * ux;
    const sy = hubCy + hubR * uy;
    const ex = nx - nodeR * ux;
    const ey = ny - nodeR * uy;
    const mx = (sx + ex) / 2;
    const my = (sy + ey) / 2;
    const px = -uy * curvature;
    const py =  ux * curvature;
    const c1x = sx + (mx - sx) * 0.65 + px;
    const c1y = sy + (my - sy) * 0.65 + py;
    const c2x = ex + (mx - ex) * 0.65 + px;
    const c2y = ey + (my - ey) * 0.65 + py;
    return `M${sx.toFixed(1)},${sy.toFixed(1)} C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
}

// ─── Types ─────────────────────────────────────────────────────────────────────
export type NetworkNode = {
    /** Unique identifier */
    id: string | number;
    /** Centre x/y in viewBox coordinates */
    cx: number;
    cy: number;
    /** Short text rendered INSIDE the circle (2–3 chars recommended) */
    label: string;
    /** Longer text rendered OUTSIDE the circle */
    sublabel?: string;
    /** 'above' | 'below' — defaults to auto based on cy vs hub */
    sublabelSide?: 'above' | 'below';
    /** Whether this node is lit up (blue glow, particles, pulse) */
    active: boolean;
    /** Pre-computed SVG path string; particles travel along this path */
    path: string;
    /** Particle travel duration in seconds (default: 1.4) */
    particleDur?: number;
    /** Particle stagger start offset in seconds (default: index * 0.13) */
    particleDelay?: number;
    /** Override the global nodeR for this specific node */
    r?: number;
    /** Small overflow badge rendered to the right of the circle (e.g. "+4") */
    badge?: string;
};

export type NetworkHubConfig = {
    cx: number;
    cy: number;
    /** Hex polygon circumradius */
    r: number;
    /** First text line (e.g. "WS") */
    line1: string;
    /** Second text line (e.g. "HUB") */
    line2?: string;
    /** Counter string displayed at the bottom (e.g. "1/8") */
    counter?: string;
    /** Number of active nodes — drives ambient glow intensity */
    activeCount: number;
};

export type NetworkAnimationMockProps = {
    /** viewBox width & height */
    width: number;
    height: number;
    hub: NetworkHubConfig;
    nodes: NetworkNode[];
    /** Default radius for every node circle */
    nodeR: number;
    /** Footer row below the SVG */
    footer?: { left: string; right: string };
    /** Tailwind class for the SVG element height (e.g. "h-28") */
    svgClassName?: string;
    /** Blue border highlight when something is active */
    active?: boolean;
    /** Stronger blue border + shadow (e.g. while form is submitting) */
    processing?: boolean;
    /**
     * Unique prefix for SVG filter/gradient IDs.
     * Must be different for each usage on the same rendered page.
     */
    idPrefix: string;
    /** Called when the user clicks a node circle. Receives the node id. */
    onNodeClick?: (id: string | number) => void;
    /** Called when the user clicks the hub hexagon. */
    onHubClick?: () => void;
};

// ─── Component ─────────────────────────────────────────────────────────────────
export function NetworkAnimationMock({
    width,
    height,
    hub,
    nodes,
    nodeR,
    footer,
    svgClassName = 'h-48 w-full',
    idPrefix,
    onNodeClick,
    onHubClick,
}: NetworkAnimationMockProps) {
    const glowSm  = `${idPrefix}-glow-sm`;
    const glowLg  = `${idPrefix}-glow-lg`;
    const dotGrid = `${idPrefix}-dots`;
    const ambient = `${idPrefix}-ambient`;

    const enabledCount = hub.activeCount;
    const bigGlow = enabledCount > Math.max(Math.floor(nodes.length / 2), 1);

    // ─── Tool Orbit Nodes ──────────────────────────────────────────────
    // List of tool labels
    const toolNodesBase = [
        { label: 'Project', icon: 'layout-dashboard', color: NET_BLUE },
        { label: 'CRM', icon: 'users', color: NET_BLUE },
        { label: 'Invoicing', icon: 'receipt', color: NET_BLUE },
        { label: 'Time', icon: 'clock', color: NET_BLUE },
        { label: 'File', icon: 'folder-open', color: NET_BLUE },
        { label: 'Reporting', icon: 'bar-chart-3', color: NET_BLUE },
        { label: 'Contracts', icon: 'file-text', color: NET_BLUE },
        { label: 'Knowledge', icon: 'book-open', color: NET_BLUE },
    ];
    // Repeat tool nodes to fill 16 circles
    const toolNodes = Array.from({ length: 16 }, (_, i) => toolNodesBase[i % toolNodesBase.length]);
    const orbitNodeR = 120;
    // Orbit ring parameters
    const orbitRadius = hub.r * 4.5;
    const orbitCx = hub.cx;
    const orbitCy = hub.cy;
    // Calculate positions for each tool node
    const toolPositions = toolNodes.map((tool, i) => {
        const angle = (2 * Math.PI * i) / toolNodes.length;
        return {
            ...tool,
            cx: orbitCx + orbitRadius * Math.cos(angle),
            cy: orbitCy + orbitRadius * Math.sin(angle),
        };
    });
    return (
        <div
            className={cn(
                'overflow-hidden',
            )}
        >
            <svg
                viewBox={`0 0 ${width} ${height}`}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className={cn('w-full', svgClassName)}
            >
                <defs>
                    <filter id={glowSm} x="-70%" y="-70%" width="240%" height="240%">
                        <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="b"/>
                        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                    </filter>
                    <filter id={glowLg} x="-100%" y="-100%" width="300%" height="300%">
                        <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/>
                        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
                    </filter>
                    <pattern id={dotGrid} x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
                        <circle cx="1" cy="1" r="0.7" fill="rgba(59,130,246,0.09)"/>
                    </pattern>
                    <radialGradient id={ambient} cx="50%" cy="50%" r="50%">
                        <stop offset="0%"   stopColor={NET_BLUE} stopOpacity="0.22"/>
                        <stop offset="100%" stopColor={NET_BLUE} stopOpacity="0"/>
                    </radialGradient>
                </defs>

                {/* Dot-grid background */}
                <rect width={width} height={height} fill={`url(#${dotGrid})`}/>

                {/* Ambient hub glow */}
                <ellipse
                    cx={hub.cx} cy={hub.cy}
                    rx={enabledCount > 0 ? hub.r * 6.0 : hub.r * 3.5}
                    ry={enabledCount > 0 ? hub.r * 5.2 : hub.r * 2.8}
                    fill={`url(#${ambient})`}
                    style={{ transition: 'rx 0.8s ease, ry 0.8s ease' }}
                >
                    {bigGlow && (
                        <>
                            <animate attributeName="rx" values={`${hub.r * 5.8};${hub.r * 7.2};${hub.r * 5.8}`} dur="3.5s" repeatCount="indefinite"/>
                            <animate attributeName="ry" values={`${hub.r * 5.0};${hub.r * 6.2};${hub.r * 5.0}`} dur="3.5s" repeatCount="indefinite"/>
                            <animate attributeName="opacity" values="0.85;0.3;0.85" dur="3.5s" repeatCount="indefinite"/>
                        </>
                    )}
                </ellipse>

                {/* Connection paths + traveling particles */}
                {nodes.map((node, i) => (
                    <g key={node.id}>
                        <path
                            d={node.path}
                            strokeWidth={node.active ? 1.5 : 0.8}
                            strokeLinecap="round"
                            strokeDasharray="400"
                            strokeDashoffset={node.active ? 0 : 400}
                            style={{
                                stroke: node.active ? NET_BLUE : 'var(--border)',
                                transition: `stroke-dashoffset 0.65s ease ${i * 55}ms, stroke 0.4s`,
                            }}
                        />
                        {node.active && [0, 0.6].map((defaultDelay, idx) => (
                            <circle key={idx} r="2.8" filter={`url(#${glowSm})`} style={{ fill: NET_BLUE_BRIGHT }}>
                                <animateMotion
                                    dur={`${node.particleDur ?? 1.4}s`}
                                    repeatCount="indefinite"
                                    begin={`${(node.particleDelay ?? i * 0.13) + defaultDelay}s`}
                                    path={node.path}
                                />
                            </circle>
                        ))}
                    </g>
                ))}

                {/* Counter-rotating hub rings */}
                <circle cx={hub.cx} cy={hub.cy} r={hub.r * 4.5} strokeWidth={3} strokeDasharray="7 5"
                    style={{ fill: 'none', stroke: NET_BLUE, opacity: 0.22 }}>
                    <animateTransform attributeName="transform" type="rotate"
                        from={`0 ${hub.cx} ${hub.cy}`} to={`360 ${hub.cx} ${hub.cy}`}
                        dur="16s" repeatCount="indefinite"/>
                </circle>
                <circle cx={hub.cx} cy={hub.cy} r={hub.r * 3.8} strokeWidth={3} strokeDasharray="4 8"
                    style={{ fill: 'none', stroke: NET_BLUE_BRIGHT, opacity: 0.15 }}>
                    <animateTransform attributeName="transform" type="rotate"
                        from={`360 ${hub.cx} ${hub.cy}`} to={`0 ${hub.cx} ${hub.cy}`}
                        dur="10s" repeatCount="indefinite"/>
                </circle>
                {/* Tool nodes on orbit ring */}
                {toolPositions.map((tool, i) => (
                    <g key={tool.label}>
                        <animateTransform
                            attributeName="transform"
                            type="rotate"
                            from={`0 ${orbitCx} ${orbitCy}`}
                            to={`360 ${orbitCx} ${orbitCy}`}
                            dur="18s"
                            repeatCount="indefinite"
                        />
                        {/* Animated particle trail */}
                        {[0, 0.7].map((delay, idx) => {
                            const gradId = `${idPrefix}-spark-grad-${i}-${idx}`;
                            const filterId = `${idPrefix}-spark-glow-${i}-${idx}`;
                                        return (
                                            <g key={idx}>
                                                <defs>
                                                    <linearGradient id={gradId} x1="0" y1="0" x2="24" y2="0" gradientUnits="userSpaceOnUse">
                                                        <stop offset="0%" stopColor="#60a5fa" stopOpacity="1" />
                                                        <stop offset="40%" stopColor="#fff" stopOpacity="0.95" />
                                                        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.85" />
                                                    </linearGradient>
                                                    <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%">
                                                        <feGaussianBlur stdDeviation="5" result="blur" />
                                                        <feMerge>
                                                            <feMergeNode in="blur" />
                                                            <feMergeNode in="SourceGraphic" />
                                                        </feMerge>
                                                    </filter>
                                                </defs>
                                                {/* Starburst spark shape */}
                                                <polygon
                                                    points="12,0 14,7 22,8 15,12 17,20 12,15 7,20 9,12 2,8 10,7"
                                                    fill={`url(#${gradId})`}
                                                    filter={`url(#${filterId})`}
                                                    opacity="0.95"
                                                >
                                                    <animateMotion
                                                        dur="2.2s"
                                                        repeatCount="indefinite"
                                                        begin={`${i * 0.12 + delay}s`}
                                                        path={`M${orbitCx},${orbitCy} L${tool.cx},${tool.cy}`}
                                                    />
                                                </polygon>
                                                {/* Trailing blur for motion effect */}
                                                <ellipse
                                                    cx="12" cy="15" rx="6" ry="2.5"
                                                    fill="#60a5fa"
                                                    opacity="0.18"
                                                >
                                                    <animateMotion
                                                        dur="2.2s"
                                                        repeatCount="indefinite"
                                                        begin={`${i * 0.12 + delay}s`}
                                                        path={`M${orbitCx},${orbitCy} L${tool.cx},${tool.cy}`}
                                                    />
                                                </ellipse>
                                </g>
                            );
                        })}
                        <circle
                            cx={tool.cx}
                            cy={tool.cy}
                            r={orbitNodeR}
                            style={{ fill: 'rgba(59,130,246,0.16)', stroke: 'none' }}
                        />
                        <title>{tool.label}</title>
                        <foreignObject
                            x={tool.cx - orbitNodeR * 0.5}
                            y={tool.cy - orbitNodeR * 0.5}
                            width={orbitNodeR}
                            height={orbitNodeR}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
                                <ToolIcon name={tool.icon} size={orbitNodeR * 0.5} color={NET_WHITE} />
                            </div>
                        </foreignObject>
                    </g>
                ))}

                {/* Hub hexagon — clickable when onHubClick provided */}
                <g
                    onClick={onHubClick}
                    style={{ cursor: onHubClick ? 'pointer' : undefined }}
                >
                    {onHubClick && <title>Toggle all</title>}
                    <polygon
                        points={hexPoints(hub.cx, hub.cy, hub.r)}
                        strokeWidth="0"
                        filter={enabledCount > 0 ? `url(#${glowLg})` : `url(#${glowSm})`}
                        style={{
                            fill: enabledCount > 0 ? 'rgba(59,130,246,0.16)' : NET_BLUE_FAINT,
                            stroke: 'none',
                            transition: 'fill 0.5s ease',
                        }}
                    />
                    {/* Hub line1 */}
                    <text
                        x={hub.cx}
                        y={hub.cy + (hub.line2 || hub.counter ? -8 : 4)}
                        textAnchor="middle" fontSize={hub.r * 0.36} fontWeight="700" fontFamily="inherit"
                        style={{ fill: NET_WHITE, letterSpacing: '0.08em' }}
                    >
                        {hub.line1}
                    </text>
                    {/* Hub line2 */}
                    {hub.line2 && (
                        <text
                            x={hub.cx} y={hub.cy + 4}
                            textAnchor="middle" fontSize={hub.r * 0.28} fontFamily="inherit"
                            style={{ fill: NET_WHITE_DIM, letterSpacing: '0.1em' }}
                        >
                            {hub.line2}
                        </text>
                    )}
                    {/* Hub counter */}
                    {hub.counter && (
                        <text
                            x={hub.cx} y={hub.cy + hub.r * 0.6}
                            textAnchor="middle" fontSize={hub.r * 0.34} fontWeight="700" fontFamily="inherit"
                            style={{ fill: enabledCount > 0 ? NET_BLUE_BRIGHT : NET_WHITE_DIM }}
                        >
                            {hub.counter}
                        </text>
                    )}
                </g>

                {/* Nodes */}
                {nodes.map((node, i) => {
                    const r = node.r ?? nodeR;
                    const sublabelBelow = node.sublabelSide === 'below'
                        ? true
                        : node.sublabelSide === 'above'
                            ? false
                            : node.cy >= hub.cy; // auto: below hub centre → label below

                    return (
                        <g
                            key={node.id}
                            onClick={onNodeClick ? () => onNodeClick(node.id) : undefined}
                            style={onNodeClick ? { cursor: 'pointer' } : undefined}
                        >
                            {/* Native SVG tooltip */}
                            {onNodeClick && <title>{node.sublabel ?? String(node.id)}</title>}
                            {/* Pulse ring */}
                            {node.active && (
                                <circle cx={node.cx} cy={node.cy} strokeWidth="1"
                                    style={{ fill: 'none', stroke: NET_BLUE }}>
                                    <animate attributeName="r"
                                        values={`${r + 2};${r + 12};${r + 2}`}
                                        dur="2.6s" repeatCount="indefinite" begin={`${i * 0.28}s`}/>
                                    <animate attributeName="opacity"
                                        values="0.25;0;0.25"
                                        dur="2.6s" repeatCount="indefinite" begin={`${i * 0.28}s`}/>
                                </circle>
                            )}

                            {/* Circle */}
                            <circle
                                cx={node.cx} cy={node.cy} r={r}
                                strokeWidth={node.active ? 1.5 : 1}
                                filter={node.active ? `url(#${glowSm})` : undefined}
                                style={{
                                    fill: node.active ? 'rgba(59,130,246,0.13)' : 'var(--muted)',
                                    stroke: node.active ? NET_BLUE : 'var(--border)',
                                    transition: `fill 0.4s ease ${i * 50}ms, stroke 0.4s ease ${i * 50}ms`,
                                }}
                            />

                            {/* Label inside circle */}
                            <text
                                x={node.cx} y={node.cy + r * 0.33}
                                textAnchor="middle"
                                fontSize={r * 0.55}
                                fontWeight="700"
                                fontFamily="inherit"
                                style={{ fill: node.active ? NET_WHITE : 'var(--muted-foreground)', transition: 'fill 0.4s' }}
                            >
                                {node.label}
                            </text>

                            {/* Overflow badge — small text to the right of the circle */}
                            {node.badge && (
                                <text
                                    x={node.cx + r + 5}
                                    y={node.cy + r * 0.35}
                                    textAnchor="start"
                                    fontSize={r * 0.5}
                                    fontWeight="700"
                                    fontFamily="inherit"
                                    style={{ fill: NET_BLUE }}
                                >
                                    {node.badge}
                                </text>
                            )}

                            {/* Sublabel outside circle */}
                            {node.sublabel && (
                                <text
                                    x={node.cx}
                                    y={sublabelBelow
                                        ? node.cy + r + 13
                                        : node.cy - r - 7}
                                    textAnchor="middle"
                                    fontSize={Math.max(r * 0.34, 7.5)}
                                    fontFamily="inherit"
                                    style={{
                                        fill: node.active ? 'rgba(255,255,255,0.75)' : 'var(--muted-foreground)',
                                        opacity: node.active ? 0.9 : 0.5,
                                    }}
                                >
                                    {node.sublabel}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>

            {footer && (
                <div className="flex items-center justify-between border-t border-border/40 px-4 py-1.5">
                    <span className="text-[10px] font-medium text-muted-foreground">{footer.left}</span>
                    <span className="text-[10px] font-medium text-muted-foreground">{footer.right}</span>
                </div>
            )}
        </div>
    );
}
