<?php

namespace App\ResourceDefinitions;

use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

class ResourceRegistrar
{
    /** @var array<string, array{definition: class-string<ResourceDefinition>, model: class-string<Model>}> */
    protected array $resources = [];

    /**
     * Register a resource definition with its associated Eloquent model.
     *
     * @param  class-string<ResourceDefinition>  $definition
     * @param  class-string<Model>  $model
     */
    public function register(string $definition, string $model): static
    {
        $instance = new $definition;
        $this->resources[$instance->name()] = [
            'definition' => $definition,
            'model' => $model,
        ];

        return $this;
    }

    /**
     * Resolve a ResourceDefinition instance by resource name.
     */
    public function definition(string $name): ResourceDefinition
    {
        $this->ensureResourceExists($name);

        return new $this->resources[$name]['definition'];
    }

    /**
     * Resolve the Eloquent model class for a resource name.
     *
     * @return class-string<Model>
     */
    public function modelClass(string $name): string
    {
        $this->ensureResourceExists($name);

        return $this->resources[$name]['model'];
    }

    /**
     * Create a new Eloquent model query builder for a resource name.
     */
    public function query(string $name): \Illuminate\Database\Eloquent\Builder
    {
        return $this->modelClass($name)::query();
    }

    /**
     * Get all registered resource names.
     *
     * @return array<string>
     */
    public function names(): array
    {
        return array_keys($this->resources);
    }

    /**
     * Check if a resource is registered.
     */
    public function has(string $name): bool
    {
        return isset($this->resources[$name]);
    }

    /**
     * Get all registered resources with their definitions for navigation.
     *
     * @return array<array{name: string, singularLabel: string, pluralLabel: string, url: string}>
     */
    public function navigationItems(): array
    {
        return collect($this->resources)->map(function (array $config, string $name) {
            $definition = new $config['definition'];

            return [
                'name' => $name,
                'singularLabel' => $definition->singularLabel(),
                'pluralLabel' => $definition->pluralLabel(),
                'url' => route("resource.{$name}.index"),
            ];
        })->values()->all();
    }

    protected function ensureResourceExists(string $name): void
    {
        if (! isset($this->resources[$name])) {
            throw new InvalidArgumentException("Resource [{$name}] is not registered.");
        }
    }
}
