<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\SessionRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Http\Resources\Json\ResourceCollection;
use Illuminate\Validation\Rule;

/** Requests for a free session, sent from the website. */
class SessionRequestController
{
    public function index(Request $request): ResourceCollection
    {
        $request->validate(['status' => ['nullable', Rule::in(SessionRequest::STATUSES)], 'per_page' => ['nullable', 'integer', 'between:1,100']]);

        return JsonResource::collection(
            SessionRequest::search($request->query('search'))
                ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
                ->latest('id')
                ->paginate($request->integer('per_page', 20))
        );
    }

    public function update(Request $request, SessionRequest $sessionRequest): JsonResponse
    {
        $sessionRequest->update($request->validate([
            'status' => ['required', Rule::in(SessionRequest::STATUSES)],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]));

        return response()->json(['data' => $sessionRequest]);
    }
}
