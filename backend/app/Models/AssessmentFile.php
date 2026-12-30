<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\URL;

/** A document, photo or video of an assessment. Private: only the coach and the club get a link, which stops working after a few hours. */
#[Fillable(['assessment_id', 'path', 'name', 'mime', 'size'])]
class AssessmentFile extends Model
{
    public const RULES = ['required', 'file', 'mimes:jpg,jpeg,png,webp,heic,pdf,doc,docx,mp4,mov,webm', 'max:51200'];

    public function assessment(): BelongsTo
    {
        return $this->belongsTo(Assessment::class);
    }

    /** @return array{id: int, name: string, mime: string, size: int, url: string} */
    public function toLink(): array
    {
        return [
            ...$this->only('id', 'name', 'mime', 'size'),
            'url' => URL::temporarySignedRoute('assessments.file', now()->startOfHour()->addHours(6), ['file' => $this->id], absolute: false),
        ];
    }
}
