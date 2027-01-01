<?php

namespace App\Http\Controllers\Site;

use App\Enums\OrderStatus;
use App\Models\ClubSession;
use App\Models\Location;
use App\Models\MembershipPlan;
use App\Models\Order;
use App\Models\Page;
use App\Services\Payments;
use App\Services\WebsiteForms;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Stripe\Exception\ApiErrorException;

/** The public website. */
class SiteController
{
    /** Address on the website => page the Admin edits under "Website and app content". */
    public const PAGES = ['about' => 'about', 'contact' => 'contact', 'terms' => 'terms', 'privacy-policy' => 'privacy', 'refund-policy' => 'refunds'];

    public function home(WebsiteForms $forms): View
    {
        return view('site.home', [
            'plans' => MembershipPlan::onSale()->get(),
            'sessions' => $forms->openTrials()->filter(fn (ClubSession $session) => $session->nextPrice() === 0)->take(3),
            'places' => Location::where('is_active', true)->orderBy('id')->get(),
        ]);
    }

    public function coaching(): View
    {
        return view('site.coaching', ['page' => Page::where('slug', 'coaching')->firstOrFail()]);
    }

    public function page(string $page): View
    {
        $slug = self::PAGES[$page];
        $view = in_array($slug, ['about', 'contact'], true) ? "site.{$slug}" : 'site.legal';

        return view($view, ['page' => Page::where('slug', $slug)->firstOrFail(), 'places' => $slug === 'contact' ? Location::where('is_active', true)->orderBy('id')->get() : []]);
    }

    public function requestSession(Request $request, WebsiteForms $forms): RedirectResponse
    {
        // People never see this field. Only automatic form fillers complete it.
        if ($request->filled('website')) {
            return to_route('site.coaching')->withFragment('free-session')->with('sent', true);
        }

        $forms->enquiry($request->all());

        return to_route('site.coaching')->withFragment('free-session')->with('sent', true);
    }

    public function membership(): View
    {
        return view('site.membership', ['plans' => MembershipPlan::onSale()->get()]);
    }

    public function plan(MembershipPlan $plan, Payments $payments): View
    {
        abort_unless($plan->is_active, 404);

        return view('site.plan', ['plan' => $plan, 'paysOnline' => $payments->enabled(), 'isDemo' => $payments->isDemo()]);
    }

    public function buy(Request $request, MembershipPlan $plan, WebsiteForms $forms, Payments $payments): RedirectResponse
    {
        abort_unless($plan->is_active, 404);
        $order = $forms->order($plan, $request->all());

        if ($order->status === OrderStatus::Requested) {
            return to_route('site.thanks', $order->token);
        }

        try {
            return redirect()->away($payments->open($order->payment, route('site.thanks', $order->token), route('site.plan', ['plan' => $plan->slug, 'cancelled' => 1])), 303);
        } catch (ApiErrorException $e) {
            report($e);
            $order->payment->delete();
            $order->delete();

            return back()->withInput()->with('problem', 'The payment page did not open. You have not been charged. Please try again in a few minutes.');
        }
    }

    public function thanks(string $token, Payments $payments): View
    {
        $order = Order::where('token', $token)->with('payment')->firstOrFail();
        if ($order->payment) {
            rescue(fn () => $payments->refresh($order->payment));
        }

        return view('site.thanks', ['order' => $order->refresh()->load('payment', 'player.membership')]);
    }
}
