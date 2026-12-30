<?php

namespace App\Http\Controllers\Site;

use App\Enums\Gender;
use App\Enums\OrderStatus;
use App\Mail\SessionRequestMail;
use App\Models\MembershipPlan;
use App\Models\Order;
use App\Models\Page;
use App\Models\SessionRequest;
use App\Models\Setting;
use App\Rules\EmailAddress;
use App\Rules\PersonName;
use App\Rules\PhoneNumber;
use App\Services\Payments;
use App\Support\Phone;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\View\View;
use Stripe\Exception\ApiErrorException;

/** The public website. */
class SiteController
{
    /** Address on the website => page the Admin edits under "Website and app content". */
    public const PAGES = ['about' => 'about', 'contact' => 'contact', 'terms' => 'terms', 'privacy-policy' => 'privacy', 'refund-policy' => 'refunds'];

    public function home(): View
    {
        return view('site.home', ['plans' => MembershipPlan::onSale()->get()]);
    }

    public function coaching(): View
    {
        return view('site.coaching', ['page' => Page::where('slug', 'coaching')->firstOrFail()]);
    }

    public function page(string $page): View
    {
        return view('site.page', ['page' => Page::where('slug', self::PAGES[$page])->firstOrFail()]);
    }

    public function requestSession(Request $request): RedirectResponse
    {
        // People never see this field. Only automatic form fillers complete it.
        if ($request->filled('website')) {
            return to_route('site.coaching')->withFragment('free-session')->with('sent', true);
        }

        $data = $request->validate([
            'programme' => ['required', Rule::in(config('site.programmes'))],
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'email' => ['required', 'string', 'max:255', new EmailAddress],
            'phone' => ['required', 'string', new PhoneNumber(mobile: true)],
            'experience' => ['required', Rule::in(config('site.experience'))],
            'days' => ['required', 'array'],
            'days.*' => [Rule::in(config('site.days'))],
            'message' => ['nullable', 'string', 'max:1000'],
            'heard_from' => ['nullable', 'string', 'max:255'],
        ], $this->messages(), ['phone' => 'mobile phone']);

        $entry = SessionRequest::create([...$data, 'phone' => Phone::normalise($data['phone']), 'days' => implode(', ', array_unique($data['days']))]);

        // The request is saved, so a mail problem must not show the visitor an error.
        rescue(fn () => Mail::to($entry->email)->send(new SessionRequestMail($entry, forClub: false)));
        if ($club = Setting::contact()['email']) {
            rescue(fn () => Mail::to($club)->send(new SessionRequestMail($entry, forClub: true)));
        }

        return to_route('site.coaching')->withFragment('free-session')->with('sent', true);
    }

    public function membership(): View
    {
        return view('site.membership', ['plans' => MembershipPlan::onSale()->get()]);
    }

    public function plan(MembershipPlan $plan, Payments $payments): View
    {
        abort_unless($plan->is_active, 404);

        return view('site.plan', ['plan' => $plan, 'paysOnline' => $payments->enabled()]);
    }

    public function buy(Request $request, MembershipPlan $plan, Payments $payments): RedirectResponse
    {
        abort_unless($plan->is_active, 404);

        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:80', new PersonName],
            'last_name' => ['required', 'string', 'max:80', new PersonName],
            'gender' => ['required', Rule::enum(Gender::class)],
            'date_of_birth' => ['required', 'date_format:Y-m-d', 'before:today', 'after:1900-01-01'],
            'school_year' => ['nullable', 'string', 'max:40'],
            'guardian_name' => [Rule::requiredIf(fn () => $this->isUnder18($request->input('date_of_birth'))), 'nullable', 'string', 'max:120', new PersonName],
            'email' => ['required', 'string', 'max:255', new EmailAddress],
            'phone' => ['required', 'string', new PhoneNumber(mobile: true)],
            'home_phone' => ['nullable', 'string', new PhoneNumber],
            'emergency_name' => ['required', 'string', 'max:120', new PersonName],
            'emergency_phone' => ['required', 'string', new PhoneNumber],
            'medical' => ['required', 'string', 'max:1000'],
            'terms' => ['accepted'],
        ], $this->messages(), ['phone' => 'mobile phone']);
        unset($data['terms']);

        $online = $payments->enabled();
        $order = Order::create([
            ...$data,
            'phone' => Phone::normalise($data['phone']),
            'home_phone' => Phone::normalise($data['home_phone'] ?? null),
            'emergency_phone' => Phone::normalise($data['emergency_phone']),
            'photo_consent' => $request->boolean('photo_consent'),
            'marketing_consent' => $request->boolean('marketing_consent'),
            'lta_registration' => $request->boolean('lta_registration'),
            'token' => Str::random(40),
            'membership_plan_id' => $plan->id,
            'plan_name' => $plan->name,
            'price_pence' => $plan->price_pence,
            'billing_type' => $plan->billing_type,
            'status' => $online ? OrderStatus::Pending : OrderStatus::Requested,
            'terms_accepted_at' => now(),
        ]);

        if (! $online) {
            $payments->announce($order);

            return to_route('site.thanks', $order->token);
        }

        try {
            return redirect()->away($payments->start($order), 303);
        } catch (ApiErrorException $e) {
            report($e);
            $order->delete();

            return back()->withInput()->with('problem', 'The payment page did not open. You have not been charged. Please try again in a few minutes.');
        }
    }

    public function thanks(string $token, Payments $payments): View
    {
        $order = Order::where('token', $token)->firstOrFail();
        rescue(fn () => $payments->refresh($order));

        return view('site.thanks', ['order' => $order]);
    }

    private function isUnder18(mixed $date): bool
    {
        $birth = is_string($date) ? rescue(fn () => Carbon::createFromFormat('Y-m-d', $date), report: false) : null;

        return $birth !== null && $birth->isAfter(now()->subYears(18));
    }

    private function messages(): array
    {
        return [
            'days.required' => 'Please choose at least one day.',
            'guardian_name.required' => 'The player is under 18, so please give the name of a parent or guardian.',
            'medical.required' => 'If there are no medical conditions, please enter none.',
            'terms.accepted' => 'Please tick this box to continue.',
            'programme.required' => 'Please choose what you are interested in.',
        ];
    }
}
