<?php

namespace App\Http\Resources;

use App\Models\Assessment;
use App\Models\AssessmentFile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Assessment */
class AssessmentResource extends JsonResource
{
    /** Files are for the coach and the club only. */
    public function __construct($resource, private bool $withFiles = false)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'booking_id' => $this->booking_id,
            'approved' => $this->approved,
            'result' => $this->approved ? 'Approved' : 'Not Approved',
            'marks' => $this->marks(),
            ...$this->resource->only(array_keys(Assessment::MARKS)),
            'level' => $this->level,
            'level_name' => $this->level?->label(),
            'remarks' => $this->remarks,
            'coach' => $this->coach?->user->name,
            'date' => $this->created_at->format('Y-m-d'),
            ...($this->withFiles ? ['files' => $this->files->map(fn (AssessmentFile $file) => $file->toLink())] : []),
        ];
    }
}
