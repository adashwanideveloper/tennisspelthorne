<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\Banner;
use App\Support\Picture;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Pictures with a short text on the Home screen of the app. */
class BannerController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Banner::orderBy('position')->orderByDesc('id')->get()->map->toRow()]);
    }

    public function store(Request $request): JsonResponse
    {
        return response()->json(['data' => Banner::create($this->validated($request))->toRow()], 201);
    }

    public function update(Request $request, Banner $banner): JsonResponse
    {
        $banner->update($this->validated($request));

        return response()->json(['data' => $banner->toRow()]);
    }

    public function image(Request $request, Banner $banner): JsonResponse
    {
        $request->validate(['image' => Picture::RULES]);
        $path = 'banners/'.Str::uuid().'.jpg';
        Storage::disk('local')->put($path, Picture::crop($request->file('image'), 1200, 600, 'image'));
        $old = $banner->image_path;
        $banner->update(['image_path' => $path]);
        if ($old) {
            Storage::disk('local')->delete($old);
        }

        return response()->json(['data' => $banner->toRow()]);
    }

    public function destroy(Banner $banner): JsonResponse
    {
        if ($banner->image_path) {
            Storage::disk('local')->delete($banner->image_path);
        }
        $banner->delete();

        return response()->json(['message' => 'Removed.']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:80'], 'text' => ['nullable', 'string', 'max:160'],
            'link' => ['nullable', 'string', 'max:255', 'regex:#^(/(book|membership|bookings|payments)|https://[^\s]+)$#'],
            'starts_on' => ['nullable', 'date_format:Y-m-d'], 'ends_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:starts_on'],
            'is_active' => ['required', 'boolean'], 'position' => ['nullable', 'integer', 'between:0,999'],
        ], ['link.regex' => 'Please choose a page of the app, or enter an address that starts with https://.', 'ends_on.after_or_equal' => 'The last day must be after the first day.']) + ['position' => 0];
    }
}
