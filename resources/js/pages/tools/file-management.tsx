import { Deferred, router, useForm } from '@inertiajs/react';
import { Archive, File, FileAudio, FileImage, FileText, FileVideo, FolderOpen, HardDrive, Loader2, Share2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as FileController from '@/actions/App/Http/Controllers/FileManagement/FileController';
import { PermissionProvider, usePermissionContext } from '@/components/permission-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table } from '@/generators/index/table';
import { SidePanelGenerator } from '@/generators/side-panel';
import ToolLayout from '@/layouts/tool-layout';
import { asPaginatedData, colorClass, formatDate, StatCard, TableSkeleton } from '@/lib/tool-helpers';
import type { ColumnDefinition, TabDefinition } from '@/types';

// ─── Types ───────────────────────────────────────────────────────────────────

type FileRow = {
    id: number;
    original_name: string;
    name: string;
    mime_type: string | null;
    size: string;
    size_bytes: number;
    is_shared: boolean;
    uploader: { id: number; name: string } | null;
    created_at: string | null;
};

type OverviewData = {
    total_files: number;
    total_size: number;
    shared_count: number;
    recent_files: Array<{
        id: number;
        original_name: string;
        mime_type: string | null;
        size: string;
        is_shared: boolean;
        uploader: { id: number; name: string } | null;
        created_at: string | null;
    }>;
};

type Props = {
    tabs: TabDefinition[];
    overview?: OverviewData;
    files_list?: FileRow[];
    shared_list?: FileRow[];
    recent_list?: FileRow[];
    readOnly?: boolean;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
    if (bytes >= 1_073_741_824) return (bytes / 1_073_741_824).toFixed(2) + ' GB';
    if (bytes >= 1_048_576) return (bytes / 1_048_576).toFixed(2) + ' MB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return bytes + ' B';
}

function mimeIcon(mime: string | null) {
    const cls = 'size-4 shrink-0';
    if (!mime) return <File className={cls} />;
    if (mime.startsWith('image/')) return <FileImage className={cls} />;
    if (mime.startsWith('video/')) return <FileVideo className={cls} />;
    if (mime.startsWith('audio/')) return <FileAudio className={cls} />;
    if (mime.includes('pdf')) return <FileText className={cls} />;
    if (mime.includes('zip') || mime.includes('tar') || mime.includes('gzip')) return <Archive className={cls} />;
    if (mime.includes('spreadsheet') || mime.includes('excel') || mime.includes('csv')) return <FileText className={cls} />;
    if (mime.includes('word') || mime.includes('document')) return <FileText className={cls} />;
    return <File className={cls} />;
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

const recentFileColumns: ColumnDefinition[] = [
    { name: 'icon', label: '', type: 'text' },
    { name: 'original_name', label: 'Name', type: 'text' },
    { name: 'size', label: 'Size', type: 'text' },
    { name: 'uploader', label: 'Uploaded By', type: 'text' },
    { name: 'created_at', label: 'Date', type: 'text' },
];

function OverviewTab({ overview }: { overview: OverviewData | undefined }) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-4">
                    <div className="grid gap-4 md:grid-cols-3">
                        {[...Array(3)].map((_, i) => (
                            <Skeleton key={i} className="h-24 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-64 rounded-xl" />
                </div>
            }
        >
            {overview && (
                <div className="flex flex-col gap-6">
                    <div className="grid gap-4 md:grid-cols-3">
                        <StatCard label="Total Files" value={overview.total_files} icon={<File className="size-4" />} />
                        <StatCard label="Storage Used" value={formatBytes(overview.total_size)} icon={<HardDrive className="size-4" />} />
                        <StatCard label="Shared Files" value={overview.shared_count} icon={<Share2 className="size-4" />} />
                    </div>
                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Files</h3>
                        {overview.recent_files.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No files uploaded yet.</p>
                        ) : (
                            <Table
                                columns={recentFileColumns}
                                data={asPaginatedData(
                                    overview.recent_files.map((f) => ({
                                        id: f.id,
                                        icon: mimeIcon(f.mime_type),
                                        original_name: f.original_name,
                                        size: f.size,
                                        uploader: f.uploader?.name ?? '—',
                                        created_at: formatDate(f.created_at),
                                    })),
                                )}
                                selectedIds={[]}
                            />
                        )}
                    </div>
                </div>
            )}
        </Deferred>
    );
}

// ─── Upload Form ─────────────────────────────────────────────────────────────

function UploadForm({ open, onClose }: { open: boolean; onClose: () => void }) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const form = useForm<{ file: File | null }>({ file: null });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post(FileController.store().url, {
            forceFormData: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'upload-form', title: 'Upload File', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="file-upload">File</Label>
                    <Input
                        id="file-upload"
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => form.setData('file', e.target.files?.[0] ?? null)}
                        required
                    />
                    {form.errors.file && <p className="text-destructive text-xs">{form.errors.file}</p>}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={form.processing || !form.data.file}>
                        {form.processing ? 'Uploading…' : 'Upload'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── File Edit Form ───────────────────────────────────────────────────────────

function FileEditForm({ file, open, onClose }: { file: FileRow | null; open: boolean; onClose: () => void }) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const form = useForm<{ original_name: string; file: File | null }>({
        original_name: '',
        file: null,
    });

    useEffect(() => {
        if (file) {
            form.setData('original_name', file.original_name);
            form.setData('file', null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    }, [file?.id]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!file) return;
        form.patch(FileController.update(file.id).url, {
            forceFormData: true,
            onSuccess: () => {
                onClose();
            },
        });
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'file-edit', title: 'Edit File', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="file-edit-name">Display Name</Label>
                    <Input
                        id="file-edit-name"
                        value={form.data.original_name}
                        onChange={(e) => form.setData('original_name', e.target.value)}
                        required
                    />
                    {form.errors.original_name && <p className="text-destructive text-xs">{form.errors.original_name}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label>Current File</Label>
                    <div className="flex items-center gap-3 rounded-md border px-3 py-2">
                        {mimeIcon(file?.mime_type ?? null)}
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{file?.original_name}</p>
                            <p className="text-muted-foreground text-xs">{file?.size}</p>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="file-edit-replace">
                        Replace File <span className="text-muted-foreground font-normal text-xs">(optional)</span>
                    </Label>
                    <Input
                        id="file-edit-replace"
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => form.setData('file', e.target.files?.[0] ?? null)}
                    />
                    {form.errors.file && <p className="text-destructive text-xs">{form.errors.file}</p>}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        Save Changes
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Files Tab ────────────────────────────────────────────────────────────────

function FilesTab({ files }: { files: FileRow[] | undefined }) {
    const [uploadOpen, setUploadOpen] = useState(false);
    const [editFile, setEditFile] = useState<FileRow | null>(null);
    const { canCreate, canUpdate, canDelete } = usePermissionContext();

    const fileColumns: ColumnDefinition[] = [
        { name: 'icon', label: '', type: 'text', sortable: false },
        { name: 'original_name', label: 'Name', type: 'text' },
        { name: 'size', label: 'Size', type: 'text' },
        { name: 'shared', label: 'Shared', type: 'text' },
        { name: 'uploader', label: 'Uploaded By', type: 'text' },
        { name: 'created_at', label: 'Date', type: 'text' },
        { name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '110px' },
    ];

    function handleDelete(file: FileRow) {
        if (confirm(`Delete "${file.original_name}"?`)) {
            router.delete(FileController.destroy(file.id).url);
        }
    }

    function handleDownload(file: FileRow) {
        window.open(FileController.download(file.id).url, '_self');
    }

    function handleToggleShare(file: FileRow) {
        router.patch(FileController.update(file.id).url, { is_shared: !file.is_shared });
    }

    return (
        <Deferred data="files_list" fallback={<TableSkeleton />}>
            {files && (
                <>
                    {canCreate && (
                        <div className="mb-4 flex justify-end">
                            <Button onClick={() => setUploadOpen(true)}>
                                <Upload className="mr-2 size-4" />
                                Upload File
                            </Button>
                        </div>
                    )}
                    {files.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No files yet. Upload your first file.</p>
                    ) : (
                        <Table
                            columns={fileColumns}
                            data={asPaginatedData(
                                files.map((f) => ({
                                    id: f.id,
                                    icon: mimeIcon(f.mime_type),
                                    original_name: f.original_name,
                                    size: f.size,
                                    shared: (
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); if (canUpdate) handleToggleShare(f); }}
                                            className={canUpdate ? 'cursor-pointer' : 'cursor-default'}
                                        >
                                            {f.is_shared ? (
                                                <Badge className={`${colorClass('green')} text-xs`}>Shared</Badge>
                                            ) : (
                                                <Badge className={`${colorClass('gray')} text-xs`}>Private</Badge>
                                            )}
                                        </button>
                                    ),
                                    uploader: f.uploader?.name ?? '—',
                                    created_at: formatDate(f.created_at),
                                    _actions: true,
                                    _onDownload: () => handleDownload(f),
                                    _onEdit: canUpdate ? () => setEditFile(f) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(f) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <UploadForm open={uploadOpen} onClose={() => setUploadOpen(false)} />
                    <FileEditForm file={editFile} open={editFile !== null} onClose={() => setEditFile(null)} />
                </>
            )}
        </Deferred>
    );
}

// ─── Shared Tab ───────────────────────────────────────────────────────────────

function SharedTab({ files }: { files: FileRow[] | undefined }) {
    const { canUpdate } = usePermissionContext();

    const sharedColumns: ColumnDefinition[] = [
        { name: 'icon', label: '', type: 'text', sortable: false },
        { name: 'original_name', label: 'Name', type: 'text' },
        { name: 'size', label: 'Size', type: 'text' },
        { name: 'uploader', label: 'Shared By', type: 'text' },
        { name: 'created_at', label: 'Date', type: 'text' },
        { name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' },
    ];

    function handleDownload(file: FileRow) {
        window.open(FileController.download(file.id).url, '_self');
    }

    function handleUnshare(file: FileRow) {
        router.patch(FileController.update(file.id).url, { is_shared: false });
    }

    return (
        <Deferred data="shared_list" fallback={<TableSkeleton />}>
            {files && (
                <>
                    {files.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No shared files. Toggle sharing on a file from the Files tab.</p>
                    ) : (
                        <Table
                            columns={sharedColumns}
                            data={asPaginatedData(
                                files.map((f) => ({
                                    id: f.id,
                                    icon: mimeIcon(f.mime_type),
                                    original_name: f.original_name,
                                    size: f.size,
                                    uploader: f.uploader?.name ?? '—',
                                    created_at: formatDate(f.created_at),
                                    _actions: true,
                                    _onDownload: () => handleDownload(f),
                                    _onDelete: canUpdate ? () => handleUnshare(f) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                </>
            )}
        </Deferred>
    );
}

// ─── Recent Tab ───────────────────────────────────────────────────────────────

const recentColumns: ColumnDefinition[] = [
    { name: 'icon', label: '', type: 'text', sortable: false },
    { name: 'original_name', label: 'Name', type: 'text' },
    { name: 'size', label: 'Size', type: 'text' },
    { name: 'uploader', label: 'Uploaded By', type: 'text' },
    { name: 'created_at', label: 'Date', type: 'text' },
    { name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '60px' },
];

function RecentTab({ files }: { files: FileRow[] | undefined }) {
    function handleDownload(file: FileRow) {
        window.open(FileController.download(file.id).url, '_self');
    }

    return (
        <Deferred data="recent_list" fallback={<TableSkeleton />}>
            {files && (
                <>
                    {files.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No recent files.</p>
                    ) : (
                        <Table
                            columns={recentColumns}
                            data={asPaginatedData(
                                files.map((f) => ({
                                    id: f.id,
                                    icon: mimeIcon(f.mime_type),
                                    original_name: f.original_name,
                                    size: f.size,
                                    uploader: f.uploader?.name ?? '—',
                                    created_at: formatDate(f.created_at),
                                    _actions: true,
                                    _onDownload: () => handleDownload(f),
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                </>
            )}
        </Deferred>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FileManagement({ tabs, overview, files_list, shared_list, recent_list }: Props) {
    return (
        <PermissionProvider>
            <ToolLayout
                title="File Management"
                description="File storage, organization, and sharing."
                icon={<FolderOpen className="size-6" />}
                tabs={tabs}
            >
                {(active) => (
                    <>
                        {active === 'overview' && <OverviewTab overview={overview} />}
                        {active === 'files' && <FilesTab files={files_list} />}
                        {active === 'shared' && <SharedTab files={shared_list} />}
                        {active === 'recent' && <RecentTab files={recent_list} />}
                    </>
                )}
            </ToolLayout>
        </PermissionProvider>
    );
}
