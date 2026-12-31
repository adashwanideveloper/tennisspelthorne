<?php

namespace App\Http\Controllers\Site;

use App\Http\Middleware\EnsureFormKey;
use App\Models\MembershipPlan;
use App\Services\Payments;
use App\Services\WebsiteForms;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

/** The free session and membership forms inside other websites. The booking form is in BookController. */
class EmbedController
{
    public function __construct(private WebsiteForms $forms, private Payments $payments) {}

    public function enquiry(Request $request): View|RedirectResponse
    {
        if ($request->isMethod('post')) {
            try {
                // Only automatic form fillers complete the hidden field.
                if (! $request->filled('website')) {
                    $this->forms->enquiry($request->all(), EnsureFormKey::source($request));
                }

                return to_route('embed.enquiry', ['sent' => 1, ...EnsureFormKey::keep()]);
            } catch (ValidationException $e) {
                $request->flash();

                return view('site.enquiry', ['sent' => false])->withErrors($e->errors());
            }
        }

        return view('site.enquiry', ['sent' => $request->boolean('sent')]);
    }

    public function plans(): View
    {
        return view('site.membership', ['plans' => MembershipPlan::onSale()->get()]);
    }

    public function membership(Request $request, MembershipPlan $plan): View|RedirectResponse
    {
        abort_unless($plan->is_active, 404);
        $page = view('site.plan', ['plan' => $plan, 'paysOnline' => $this->payments->enabled(), 'isDemo' => $this->payments->isDemo()]);

        if ($request->isMethod('post')) {
            try {
                $order = $this->forms->order($plan, $request->all(), EnsureFormKey::source($request));

                return to_route('embed.order', ['token' => $order->token, ...EnsureFormKey::keep()]);
            } catch (ValidationException $e) {
                $request->flash();

                return $page->withErrors($e->errors());
            }
        }

        return $page;
    }
}
