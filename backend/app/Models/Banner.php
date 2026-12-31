<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** News on the Home screen of the app. */
#[Fillable(['title', 'text', 'image_path', 'link', 'starts_on', 'ends_on', 'is_active', 'position'])]
class Banner extends Model
{
    protected $attributes = ['text' => null, 'image_path' => null, 'link' => null, 'starts_on' => null, 'ends_on' => null, 'is_active' => true, 'position' => 0];

    protected function casts(): array
    {
        return ['starts_on' => 'date:Y-m-d', 'ends_on' => 'date:Y-m-d', 'is_active' => 'boolean', 'position' => 'integer'];
    }

    public function scopeShowing(Builder $query): void
    {
        $today = now(config('club.timezone'))->toDateString();
        $query->where('is_active', true)
            ->where(fn ($q) => $q->whereNull('starts_on')->orWhereDate('starts_on', '<=', $today))
            ->where(fn ($q) => $q->whereNull('ends_on')->orWhereDate('ends_on', '>=', $today))
            ->orderBy('position')->orderByDesc('id');
    }

    /** Without a host, like the photos of players. The address changes with the picture, so it can be cached. */
    public function imageUrl(): ?string
    {
        // The demo uses pictures of the website.
        if (str_starts_with((string) $this->image_path, 'site/')) {
            return "/{$this->image_path}";
        }

        return $this->image_path ? route('banners.image', ['banner' => $this->id, 'v' => substr(md5($this->image_path), 0, 8)], absolute: false) : null;
    }

    public function toRow(): array
    {
        $today = now(config('club.timezone'))->toDateString();

        return [
            ...$this->only('id', 'title', 'text', 'link', 'is_active', 'position'), 'image_url' => $this->imageUrl(),
            'starts_on' => $this->starts_on?->format('Y-m-d'), 'ends_on' => $this->ends_on?->format('Y-m-d'),
            'status' => match (true) {
                ! $this->is_active => 'Switched off',
                $this->ends_on !== null && $this->ends_on->format('Y-m-d') < $today => 'Ended',
                $this->starts_on !== null && $this->starts_on->format('Y-m-d') > $today => 'Planned',
                default => 'Showing',
            },
        ];
    }
}
