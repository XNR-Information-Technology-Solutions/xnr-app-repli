<?php

namespace App\Http\Controllers\Communication;

use App\Enums\MessageStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\Message;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);
        $workspace ??= Workspace::findOrFail($workspaceId);

        $this->authorize('create', [Message::class, $workspace]);

        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'in:draft,sent'],
            'is_pinned' => ['boolean'],
        ]);

        $record = Message::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'created_by' => $request->user()->id,
            'status' => $data['status'] ?? MessageStatus::Draft->value,
        ]));

        if ($record->status === MessageStatus::Sent && ! $record->sent_at) {
            $record->update(['sent_at' => now()]);
        }

        return back()->with('success', 'Message created.');
    }

    public function update(Request $request, Message $message): RedirectResponse
    {
        $this->authorize('update', $message);

        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['nullable', 'string'],
            'status' => ['nullable', 'string', 'in:draft,sent'],
            'is_pinned' => ['boolean'],
        ]);

        if (isset($data['status']) && $data['status'] === MessageStatus::Sent->value && $message->status !== MessageStatus::Sent) {
            $data['sent_at'] = now();
        }

        $message->update($data);

        return back()->with('success', 'Message saved.');
    }

    public function destroy(Message $message): RedirectResponse
    {
        $this->authorize('delete', $message);

        $message->delete();

        return back()->with('success', 'Message deleted.');
    }
}
