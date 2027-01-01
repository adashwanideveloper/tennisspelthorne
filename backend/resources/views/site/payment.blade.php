@php use App\Enums\PaymentStatus; use App\Services\Payments; use App\Support\Money; @endphp
@extends('site.layout', ['plain' => true])
@section('title', 'Payment '.$payment->code)
@section('private', '1')
@section('main')
<div class="result-page">
<section class="result receipt">
    @if (session('problem'))<p class="notice bad" role="alert">{{ session('problem') }}</p>@endif
    @switch($payment->status)
        @case(PaymentStatus::Paid)
            @include('site.icon', ['name' => 'done', 'class' => 'mark'])
            <h1>Paid. Thank you!</h1>
            <p>This page is your receipt.</p>
            @break
        @case(PaymentStatus::Refunded)
            @include('site.icon', ['name' => 'receipt', 'class' => 'mark'])
            <h1>This payment was refunded</h1>
            <p>{{ Money::show($payment->amount_pence) }} went back to you on {{ $payment->refunded_at->format('j F Y') }}.</p>
            @break
        @case(PaymentStatus::Cancelled)
            @include('site.icon', ['name' => 'alert', 'class' => 'mark off'])
            <h1>This payment is no longer needed</h1>
            <p>Nothing was charged.</p>
            @break
        @case(PaymentStatus::Failed)
            @include('site.icon', ['name' => 'alert', 'class' => 'mark bad'])
            <h1>The payment did not work</h1>
            <p>Nothing was charged. Please try again with this or another card.</p>
            @break
        @default
            @include('site.icon', ['name' => 'card', 'class' => 'mark'])
            <h1>{{ Money::show($payment->amount_pence) }} to pay</h1>
            @if ($payment->stripe_session_id)<p>If you have just paid, this can take a minute. <a href="{{ url()->full() }}">Check again</a></p>@endif
    @endswitch

    @if ($app)
        <p class="no-print"><a class="button" href="{{ $app }}">Back to the app</a></p>
    @elseif ($canPay)
        <p class="no-print"><a class="button" href="{{ route('site.payment.open', $payment->token) }}">{{ $payment->status === PaymentStatus::Failed ? 'Try again' : 'Pay by card' }}</a></p>
    @elseif ($payment->isOpen())
        <p>Please pay at the club, or <a href="{{ route('site.page', 'contact') }}">contact us</a>.</p>
    @endif

    <dl class="facts">
        <div><dt>For</dt><dd>{{ $payment->description }}</dd></div>
        @foreach (Payments::receiptFacts($payment) as $label => $value)<div><dt>{{ $label }}</dt><dd>{{ $value }}</dd></div>@endforeach
        <div><dt>Name</dt><dd>{{ $payment->payer_name }}</dd></div>
        @if ($payment->player?->membership && $payment->membership_plan_id && $payment->paid_at)<div><dt>Membership ID</dt><dd>{{ $payment->player->membership->code }}</dd></div>@endif
        @if ($payment->period_from)<div><dt>Period</dt><dd>{{ $payment->period_from->format('j F Y') }} to {{ $payment->period_to->format('j F Y') }}</dd></div>@endif
        <div><dt>{{ $payment->paid_at ? 'Paid to' : 'Pay to' }}</dt><dd>{{ config('site.company') }}</dd></div>
    </dl>
    @if ($payment->paid_at)<p class="no-print"><button class="button line" onclick="print()">Print or save as PDF</button></p>@endif
</section>
</div>
@endsection
