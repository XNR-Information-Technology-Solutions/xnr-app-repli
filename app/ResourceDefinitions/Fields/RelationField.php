<?php

namespace App\ResourceDefinitions\Fields;

class RelationField extends Field
{
    protected string $type = 'relation';

    protected string $resource;

    protected string $displayField = 'name';

    protected string $valueField = 'id';

    protected string $searchUrl;

    protected bool $multiple = false;

    public function resource(string $resource): static
    {
        $this->resource = $resource;

        return $this;
    }

    public function displayField(string $displayField): static
    {
        $this->displayField = $displayField;

        return $this;
    }

    public function valueField(string $valueField): static
    {
        $this->valueField = $valueField;

        return $this;
    }

    public function searchUrl(string $searchUrl): static
    {
        $this->searchUrl = $searchUrl;

        return $this;
    }

    public function multiple(bool $multiple = true): static
    {
        $this->multiple = $multiple;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return array_merge(parent::toArray(), [
            'multiple' => $this->multiple ?: null,
            'relation' => [
                'resource' => $this->resource ?? '',
                'displayField' => $this->displayField,
                'valueField' => $this->valueField,
                'searchUrl' => $this->searchUrl ?? '',
            ],
        ]);
    }

    /**
     * @return array<string>
     */
    public function getValidationRules(): array
    {
        $rules = parent::getValidationRules();

        if ($this->multiple) {
            $rules[] = 'array';
        } else {
            $rules[] = 'integer';
            $rules[] = 'exists:'.str($this->resource ?? '')->snake()->plural()->toString().',id';
        }

        return $rules;
    }
}
