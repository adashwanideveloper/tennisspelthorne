<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\Role;
use App\Enums\Stage;
use App\Models\Announcement;
use App\Models\Notice;
use App\Models\User;
use App\Services\Push;
use App\Support\ApiError;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Http\Resources\Json\ResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** A message to many families: in the app and as a notification on the phone. */
class AnnouncementController
{
    private const AUDIENCES = ['everyone' => 'All families', 'members' => 'Members', 'class' => 'One class'];

    public function index(Request $request): ResourceCollection
    {
        return JsonResource::collection(Announcement::with('programme:id,name')->latest('id')->paginate(20)->through(fn (Announcement $sent) => [
            ...$sent->only('id', 'title', 'body', 'recipients', 'created_at'), 'audience' => $sent->audience === 'class' ? ($sent->programme->name ?? 'A class') : self::AUDIENCES[$sent->audience],
        ]));
    }

    public function store(Request $request, Push $push): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:100'], 'body' => ['required', 'string', 'max:1000'], 'audience' => ['required', Rule::in(array_keys(self::AUDIENCES))],
            'programme_id' => ['required_if:audience,class', 'nullable', 'integer', 'exists:programmes,id'],
        ], ['audience.*' => 'Please choose who gets the message.', 'programme_id.*' => 'Please choose a class.']);
        $data['programme_id'] = $data['audience'] === 'class' ? $data['programme_id'] : null;

        $ids = User::where('role', Role::Parent)->where('is_active', true)
            // People from an import who are not invited yet know nothing about the app.
            ->where(fn ($query) => $query->whereNull('import_id')->orWhereNotNull('invited_at')->orWhereNotNull('last_login_at'))
            ->when($data['audience'] !== 'everyone', fn ($query) => $query->whereHas('guardian.players', fn (Builder $players) => $players->where('is_active', true)->when(
                $data['audience'] === 'members',
                fn ($query) => $query->where('stage', Stage::Member),
                fn ($query) => $query->where(fn ($q) => $q
                    ->whereHas('programmes', fn ($programme) => $programme->whereKey($data['programme_id']))
                    ->orWhereHas('bookings', fn ($booking) => $booking->live()->whereHas('session', fn ($session) => $session->upcoming()->where('programme_id', $data['programme_id'])))),
            )))->pluck('id');

        if ($ids->isEmpty()) {
            throw new ApiError('nobody', 'There is nobody in this group yet.');
        }

        $sent = DB::transaction(function () use ($data, $ids) {
            $row = ['kind' => 'news', 'title' => $data['title'], 'body' => $data['body'], 'link' => '/notices', 'created_at' => now(), 'updated_at' => now()];
            $ids->chunk(500)->each(fn ($part) => Notice::insert($part->map(fn (int $id) => [...$row, 'user_id' => $id])->values()->all()));

            return Announcement::create([...$data, 'recipients' => $ids->count()]);
        });

        defer(fn () => $ids->chunk(1000)->each(fn ($part) => rescue(fn () => $push->send($part->values()->all(), $data['title'], $data['body'], '/notices'))));

        return response()->json(['data' => $sent], 201);
    }
}
