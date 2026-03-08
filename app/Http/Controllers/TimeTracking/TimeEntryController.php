<?php

namespace App\Http\Controllers\TimeTracking;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SelectWorkspaceController;
use App\Models\TimeEntry;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class TimeEntryController extends Controller
{
    /**
     * Store a new time entry or start a new timer.
     *
     * When `started_at` is provided without `ended_at` the entry is treated as a
     * running timer (ended_at / duration_seconds remain null). When both are given
     * the duration is computed automatically.
     */
    public function store(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');

        $this->authorize('create', [TimeEntry::class, $workspace]);

        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $data = $request->validate([
            'description' => ['nullable', 'string', 'max:500'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'billable' => ['boolean'],
            'started_at' => ['required', 'date'],
            'ended_at' => ['nullable', 'date', 'after:started_at'],
            'date' => ['required', 'date'],
        ]);

        $durationSeconds = null;

        if (isset($data['ended_at'])) {
            $durationSeconds = (int) Carbon::parse($data['started_at'])
                ->diffInSeconds(Carbon::parse($data['ended_at']));
        }

        TimeEntry::create(array_merge($data, [
            'workspace_id' => $workspaceId,
            'user_id' => $request->user()->id,
            'duration_seconds' => $durationSeconds,
        ]));

        return back()->with('success', 'Time entry saved.');
    }

    /**
     * Update an existing time entry.
     *
     * Stopping a timer: include `ended_at` in the request payload. The
     * duration_seconds will be recomputed from started_at → ended_at.
     */
    public function update(Request $request, TimeEntry $timeEntry): RedirectResponse
    {
        $this->authorize('update', $timeEntry);

        $data = $request->validate([
            'description' => ['nullable', 'string', 'max:500'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'billable' => ['boolean'],
            'invoiced' => ['boolean'],
            'started_at' => ['sometimes', 'date'],
            'ended_at' => ['nullable', 'date'],
            'date' => ['sometimes', 'date'],
        ]);

        // Recompute duration whenever both timestamps are available.
        $startedAt = isset($data['started_at'])
            ? Carbon::parse($data['started_at'])
            : $timeEntry->started_at;

        $endedAt = array_key_exists('ended_at', $data)
            ? ($data['ended_at'] ? Carbon::parse($data['ended_at']) : null)
            : $timeEntry->ended_at;

        if ($startedAt && $endedAt && $endedAt->lessThanOrEqualTo($startedAt)) {
            throw ValidationException::withMessages([
                'ended_at' => ['End time must be after start time.'],
            ]);
        }

        $data['duration_seconds'] = ($startedAt && $endedAt)
            ? (int) abs($startedAt->diffInSeconds($endedAt))
            : null;

        $timeEntry->update($data);

        return back()->with('success', 'Time entry saved.');
    }

    /**
     * Delete a time entry.
     */
    public function destroy(TimeEntry $timeEntry): RedirectResponse
    {
        $this->authorize('delete', $timeEntry);

        $timeEntry->delete();

        return back()->with('success', 'Time entry deleted.');
    }

    /**
     * Mark a batch of time entries as invoiced.
     */
    public function markInvoiced(Request $request): RedirectResponse
    {
        /** @var \App\Models\Workspace|null $workspace */
        $workspace = $request->attributes->get('workspace');
        $workspaceId = $workspace?->id ?? $request->session()->get(SelectWorkspaceController::SESSION_KEY);

        $data = $request->validate([
            'entry_ids' => ['required', 'array', 'min:1'],
            'entry_ids.*' => ['integer', 'exists:time_entries,id'],
        ]);

        TimeEntry::query()
            ->forWorkspace($workspaceId)
            ->whereIn('id', $data['entry_ids'])
            ->update(['invoiced' => true]);

        return back()->with('success', 'Entries marked as invoiced.');
    }
}
