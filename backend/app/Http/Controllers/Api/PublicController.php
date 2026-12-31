<?php

namespace App\Http\Controllers\Api;

use App\Models\AssessmentFile;
use App\Models\Banner;
use App\Models\Location;
use App\Models\MembershipPlan;
use App\Models\Page;
use App\Models\Player;
use App\Models\Setting;
use App\Models\Sport;
use App\Services\Payments;
use App\Services\Sms;
use App\Services\SocialLogin;
use App\Support\Money;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

/** What the app may read without a login. */
class PublicController
{
    /** The choices in the "Add child" form, and the ways to log in that are set up. */
    public function options(SocialLogin $social, Sms $sms, Payments $payments): JsonResponse
    {
        return response()->json(['data' => [
            'sports' => Sport::where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'locations' => Location::where('is_active', true)->orderBy('name')->get(['id', 'name', 'address']),
            'login' => ['google' => $social->hasGoogle(), 'apple' => $social->hasApple(), 'mobile_code' => $sms->enabled()],
            'pays_online' => $payments->enabled(),
        ]]);
    }

    /** Memberships on sale. The app opens `url` in the browser, where people can buy one. */
    public function plans(): JsonResponse
    {
        return response()->json(['data' => MembershipPlan::onSale()->get()->map(fn (MembershipPlan $plan) => [
            'id' => $plan->id,
            'name' => $plan->name,
            'price' => Money::show($plan->price_pence),
            'period' => Money::period($plan->billing_type),
            'features' => $plan->featureList(),
            'path' => route('site.plan', $plan->slug, absolute: false),
        ])]);
    }

    public function page(string $slug): JsonResponse
    {
        $page = Page::where('slug', $slug)->firstOrFail(['slug', 'title', 'body']);

        return response()->json(['data' => [
            ...$page->toArray(),
            ...($slug === 'contact' ? ['contact' => Setting::contact()] : []),
        ]]);
    }

    /** Only reachable through a signed link, see AssessmentFile::toLink(). */
    public function assessmentFile(AssessmentFile $file): Response
    {
        abort_unless(Storage::disk('local')->exists($file->path), 404);

        return Storage::disk('local')->response($file->path, $file->name, ['Cache-Control' => 'private, max-age=3600', 'X-Content-Type-Options' => 'nosniff']);
    }

    public function banner(Banner $banner): Response
    {
        abort_unless($banner->image_path && Storage::disk('local')->exists($banner->image_path), 404);

        return Storage::disk('local')->response($banner->image_path, null, ['Cache-Control' => 'public, max-age=604800']);
    }

    /** Only reachable through a signed link, see PlayerPhotos::url(). */
    public function photo(Player $player): Response
    {
        abort_unless($player->photo_path && Storage::disk('local')->exists($player->photo_path), 404);

        return Storage::disk('local')->response($player->photo_path, null, ['Cache-Control' => 'private, max-age=3600']);
    }
}
