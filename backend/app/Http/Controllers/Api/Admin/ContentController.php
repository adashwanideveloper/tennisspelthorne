<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\Page;
use App\Models\Setting;
use App\Rules\EmailAddress;
use App\Rules\PhoneNumber;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** The texts, contact details and download links on the website and in the app. */
class ContentController
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => [
            'pages' => Page::orderBy('id')->get(['slug', 'title', 'body', 'updated_at']),
            'contact' => Setting::contact(),
            'app' => Setting::app(),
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
        $this->save('contact_', $data);

        return response()->json(['data' => Setting::contact()]);
    }

    /** The buttons "Get the app" on the website. Without a link it says that the app is coming soon. */
    public function updateApp(Request $request): JsonResponse
    {
        $this->save('app_', $request->validate([
            'ios' => ['present', 'nullable', 'string', 'max:255', 'url:https', 'regex:#^https://(apps|testflight)\.apple\.com/#i'],
            'android' => ['present', 'nullable', 'string', 'max:255', 'url:https', 'regex:#^https://play\.google\.com/#i'],
        ], [
            'ios.*' => 'Please paste the link of the App Store. It starts with https://apps.apple.com/.',
            'android.*' => 'Please paste the link of Google Play. It starts with https://play.google.com/.',
        ]));

        return response()->json(['data' => Setting::app()]);
    }

    private function save(string $prefix, array $values): void
    {
        foreach ($values as $key => $value) {
            Setting::updateOrCreate(['key' => $prefix.$key], ['value' => $value]);
        }
    }
}
