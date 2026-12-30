<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\Page;
use App\Models\Setting;
use App\Rules\EmailAddress;
use App\Rules\PhoneNumber;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** The texts and contact details shown in the app. */
class ContentController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => [
            'pages' => Page::orderBy('id')->get(['slug', 'title', 'body', 'updated_at']),
            'contact' => Setting::contact(),
        ]]);
    }

    public function updatePage(Request $request, string $slug): JsonResponse
    {
        $page = Page::where('slug', $slug)->firstOrFail();
        $page->update($request->validate(['title' => ['required', 'string', 'max:120'], 'body' => ['required', 'string', 'max:60000']]));

        return response()->json(['data' => $page->only('slug', 'title', 'body', 'updated_at')]);
    }

    public function updateContact(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['nullable', 'string', 'max:255', new EmailAddress],
            'phone' => ['nullable', 'string', new PhoneNumber],
            'address' => ['nullable', 'string', 'max:500'],
        ]);
        $data['phone'] = Phone::normalise($data['phone'] ?? null);

        foreach ($data as $key => $value) {
            Setting::updateOrCreate(['key' => "contact_{$key}"], ['value' => $value]);
        }

        return response()->json(['data' => Setting::contact()]);
    }
}
