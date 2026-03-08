<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\ResourceDefinitions\Admin\ClientDefinition;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClientController extends Controller
{
    public function index(Request $request): Response
    {
        $definition = ClientDefinition::make();

        $query = Client::query();

        $definition->applyIndexQuery($query, $request);

        $data = $query
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Client $client) => [
                'id' => $client->id,
                'slug' => $client->slug,
                'name' => $client->name,
                'industry' => $client->industry,
                'status' => $client->status,
            ]);

        $resource = array_merge($definition->toIndex(), [
            'showUrl' => urldecode(route('admin.clients.show', ['client' => ':slug'])),
        ]);

        $activeFilters = array_merge(
            $request->only('search'),
            collect($request->input('filter', []))
                ->mapWithKeys(fn ($value, $key) => ["filter[{$key}]" => $value])
                ->all(),
        );

        return Inertia::render('admin/clients/index', [
            'resource' => $resource,
            'data' => $data,
            'filters' => array_filter($activeFilters, fn ($v) => filled($v)),
            'sort' => $request->input('sort'),
            'direction' => $request->input('direction', 'asc'),
        ]);
    }

    public function show(Client $client): Response
    {
        return Inertia::render('admin/clients/show', [
            'client' => [
                'id' => $client->id,
                'name' => $client->name,
                'slug' => $client->slug,
                'email' => $client->email,
                'phone' => $client->phone,
                'website' => $client->website,
                'address' => $client->address,
                'industry' => $client->industry,
                'status' => $client->status,
                'notes' => $client->notes,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'website' => ['nullable', 'url', 'max:255'],
            'address' => ['nullable', 'string'],
            'industry' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        $data['status'] = 'active';

        Client::create($data);

        return redirect()->route('admin.clients.index')->with('success', 'Client created.');
    }

    public function update(Request $request, Client $client): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'website' => ['nullable', 'url', 'max:255'],
            'address' => ['nullable', 'string'],
            'industry' => ['nullable', 'string', 'max:100'],
            'status' => ['required', 'in:active,inactive'],
            'notes' => ['nullable', 'string'],
        ]);

        $client->update($data);

        return back()->with('success', 'Client saved.');
    }

    public function destroy(Client $client): RedirectResponse
    {
        $client->delete();

        return redirect()->route('admin.clients.index')->with('success', 'Client deleted.');
    }
}
