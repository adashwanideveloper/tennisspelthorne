<?php

namespace App\Services;

use App\Enums\Attendance;
use App\Enums\Level;
use App\Enums\Stage;
use App\Models\Assessment;
use App\Models\AssessmentFile;
use App\Models\Booking;
use App\Models\Coach;
use App\Models\Offer;
use App\Models\Player;
use App\Support\ApiError;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/** The result of a trial, and what follows from it: a membership offer or the end of the journey. */
class Assessments
{
    private const FILES = 6;

    public function __construct(private Notices $notices) {}

    public static function rules(): array
    {
        return [
            ...array_fill_keys(array_keys(Assessment::MARKS), ['required', 'integer', 'between:1,5']),
            'remarks' => ['required', 'string', 'min:10', 'max:3000'],
            'approved' => ['required', 'boolean'],
            'level' => ['nullable', 'required_if_accepted:approved', Rule::enum(Level::class)],
        ];
    }

    public static function messages(): array
    {
        return [
            ...array_combine(array_map(fn ($mark) => "{$mark}.required", array_keys(Assessment::MARKS)), array_map(fn ($label) => 'Please give points for '.lcfirst($label).'.', Assessment::MARKS)),
            'remarks.required' => 'Please write a few words for the family.',
            'remarks.min' => 'Please write a little more, at least one sentence.',
            'approved.required' => 'Please choose approved or not approved.',
            'level.required_if_accepted' => 'Please choose a training level.',
        ];
    }

    public function save(Booking $booking, ?Coach $coach, array $data): Assessment
    {
        if (! $booking->session->programme->isTrial() || $booking->attendance !== Attendance::Present) {
            throw new ApiError('not_present', 'A result can be saved once the player is marked present at a trial.', 409);
        }

        $previous = $booking->assessment;
        $player = $booking->player;

        // Later steps build on this result, so it is final once the family has moved on.
        if ($previous && (in_array($player->stage, [Stage::Member, Stage::Lapsed], true) || $player->assessments()->where('id', '>', $previous->id)->exists() || $player->stage === Stage::Provisional)) {
            throw new ApiError('final', 'This result can no longer be changed.', 409);
        }

        $assessment = DB::transaction(function () use ($booking, $coach, $data, $player) {
            $assessment = Assessment::updateOrCreate(['booking_id' => $booking->id], [
                ...$data, 'level' => $data['approved'] ? $data['level'] : null, 'player_id' => $player->id,
                'coach_id' => $coach?->id ?? $booking->session->coach_id,
            ]);

            if ($assessment->approved) {
                $offer = Offer::firstOrNew(['assessment_id' => $assessment->id], ['player_id' => $player->id, 'expires_on' => $this->offerEnds()]);
                $offer->fill(['level' => $assessment->level])->save();
            } else {
                Offer::where('assessment_id', $assessment->id)->delete();
            }

            $player->update(['stage' => $assessment->approved ? Stage::Offered : Stage::Closed]);

            return $assessment;
        });
        $booking->setRelation('assessment', $assessment);

        if ($previous?->approved !== $assessment->approved) {
            $this->tell($booking, $assessment);
        }

        return $assessment;
    }

    /** After "Not Approved", or when an offer has run out, the club can let a child try once more. */
    public function allowAnotherTrial(Player $player): void
    {
        if (! in_array($player->stage, [Stage::Closed, Stage::Offered, Stage::Lapsed], true)) {
            throw new ApiError('closed', "{$player->first_name} can already book a trial.", 409);
        }

        $player->update(['stage' => Stage::Registered]);
        $this->notices->send($this->notices->parentOf($player), 'info', "{$player->first_name} can book another trial", 'The club has opened a new trial for you. Choose a date in the app.', '/book');
    }

    public function addFile(Assessment $assessment, UploadedFile $file): AssessmentFile
    {
        if ($assessment->files()->count() >= self::FILES) {
            throw new ApiError('too_many', 'An assessment can have up to '.self::FILES.' files.');
        }

        return $assessment->files()->create([
            'path' => $file->store("assessments/{$assessment->id}", 'local'),
            'name' => mb_substr($file->getClientOriginalName(), -200),
            'mime' => $file->getMimeType() ?? 'application/octet-stream',
            'size' => $file->getSize(),
        ]);
    }

    public function removeFile(AssessmentFile $file): void
    {
        Storage::disk('local')->delete($file->path);
        $file->delete();
    }

    private function offerEnds(): string
    {
        return now(config('club.timezone'))->addDays(config('club.booking.offer_days'))->toDateString();
    }

    private function tell(Booking $booking, Assessment $assessment): void
    {
        $name = $booking->player->first_name;
        $offer = $assessment->offer()->first();

        $this->notices->send(
            $this->notices->parentOf($booking->player), 'result',
            $assessment->approved ? "{$name}'s trial is approved" : "The result of {$name}'s trial",
            $assessment->approved
                ? "Well done, {$name}! You can now choose a membership. The coach recommends {$assessment->level->label()} level."
                : "Thank you for coming. We cannot offer {$name} a place at the moment. You can read the coach's remarks in the app, and the club is happy to talk about it.",
            "/child/{$booking->player_id}/result",
            array_filter(['Trial Booking ID' => $booking->code, 'Result' => $assessment->approved ? 'Approved' : 'Not Approved', 'Offer valid until' => $offer?->expires_on?->format('j F Y')]),
        );
    }
}
