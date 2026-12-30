<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\Location;
use App\Models\Sport;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** The sports and training locations offered in the app. Both work the same way. */
class ListController
{
    private const MODELS = ['sports' => Sport::class, 'locations' => Location::class];

    public function index(string $list): JsonResponse
    {
        return response()->json(['data' => self::MODELS[$list]::withCount('players')->orderBy('name')->get()]);
    }

    public function store(Request $request, string $list): JsonResponse
    {
        $item = self::MODELS[$list]::create($this->validated($request, $list));

        return response()->json(['data' => $item->loadCount('players')], 201);
    }

    public function update(Request $request, string $list, int $id): JsonResponse
    {
        $item = self::MODELS[$list]::findOrFail($id);
        $item->update($this->validated($request, $list, $item));

        return response()->json(['data' => $item->loadCount('players')]);
    }

    private function validated(Request $request, string $list, ?Model $item = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique($list)->ignore($item?->getKey())],
            'is_active' => ['sometimes', 'boolean'],
            ...($list === 'locations' ? ['address' => ['nullable', 'string', 'max:255']] : []),
        ], ['name.unique' => 'This name is already in the list.']);
    }
}
