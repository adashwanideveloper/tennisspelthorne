<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;

/**
 * Every word typed must match at least one column, so "mia morgan" finds Mia Morgan.
 * Columns may point at a relation: "user.email".
 */
trait Searchable
{
    /** @return list<string> */
    abstract public static function searchColumns(): array;

    public function scopeSearch(Builder $query, ?string $text): void
    {
        foreach (preg_split('/\s+/', trim((string) $text), -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $query->where(function (Builder $query) use ($word) {
                foreach (static::searchColumns() as $column) {
                    $split = strrpos($column, '.');

                    $split === false
                        ? $query->orWhereLike($column, "%{$word}%")
                        : $query->orWhereHas(substr($column, 0, $split), fn (Builder $q) => $q->whereLike(substr($column, $split + 1), "%{$word}%"));
                }
            });
        }
    }
}
