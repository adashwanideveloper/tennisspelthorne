<?php

namespace App\Http\Controllers\Site;

use App\Enums\PaymentMethod;
use App\Models\Payment;
use App\Services\Memberships;
use App\Services\Payments;
use App\Services\Shop;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Stripe\Exception\ApiErrorException;

/** One page for each payment: it can be paid here, and afterwards it is the receipt. The address is secret. */
class PaymentController
{
    public function __construct(private Payments $payments) {}

    public function show(Request $request, Payment $payment): View
    {
        rescue(fn () => $this->payments->refresh($payment));

        return view('site.payment', [
            'payment' => $payment->refresh()->load('player.membership', 'plan', 'booking'),
            'canPay' => $payment->isOpen() && $this->payments->enabled() && ! $this->problem($payment),
            'app' => Shop::safeLink($request->query('app')),
        ]);
    }

    public function open(Payment $payment): RedirectResponse
    {
        $page = route('site.payment', $payment->token);
        if (! $payment->isOpen() || ! $this->payments->enabled() || $this->problem($payment)) {
            return redirect($page);
        }

        try {
            return redirect()->away($this->payments->open($payment, $page, $page), 303);
        } catch (ApiErrorException $e) {
            report($e);

            return redirect($page)->with('problem', 'The payment page did not open. You have not been charged. Please try again in a few minutes.');
        }
    }

    /** The pretend payment page. No money moves, and it does not exist once there are Stripe keys or in production. */
    public function demo(Request $request, Payment $payment): View|RedirectResponse
    {
        abort_unless($this->payments->isDemo(), 404);
        $back = $this->ownPage($request->input('back')) ?? route('site.payment', $payment->token);
        $cancel = $this->ownPage($request->input('cancel')) ?? $back;

        if (! $payment->isOpen()) {
            return redirect($back);
        }

        if ($request->isMethod('post')) {
            $request->input('result') === 'paid'
                ? $this->payments->settle($payment, PaymentMethod::Online, 'DEMO-'.mb_strtoupper(mb_substr($payment->token, 0, 10)))
                : $this->payments->fail($payment);

            return redirect($back);
        }

        return view('site.demo-payment', ['payment' => $payment, 'back' => $back, 'cancel' => $cancel]);
    }

    /** An old link must not renew a membership that is fine. */
    private function problem(Payment $payment): bool
    {
        return $payment->plan && $payment->player && ! $payment->is_request && app(Memberships::class)->buyProblem($payment->player) !== null;
    }

    private function ownPage(mixed $url): ?string
    {
        return is_string($url) && str_starts_with($url, url('/').'/') ? $url : null;
    }
}
