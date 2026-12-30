<?php

namespace App\Models\Concerns;

/**
 * Gives a record its public ID (PAR-000124, PLY-000201, COA-000003) as soon as it is created.
 * It comes from the database ID, so it is unique and never changes.
 */
trait HasCode
{
    abstract public static function codePrefix(): string;

    protected static function bootHasCode(): void
    {
        static::created(function (self $model) {
            $model->forceFill(['code' => $model->ownPrefix().'-'.str_pad((string) $model->getKey(), 6, '0', STR_PAD_LEFT)])->saveQuietly();
        });
    }

    /** Models with more than one kind of ID choose here. */
    protected function ownPrefix(): string
    {
        return static::codePrefix();
    }
}
