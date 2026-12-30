@php use App\Enums\OrderStatus; use App\Support\Money; @endphp
@extends('site.layout')
@section('title', 'Your membership')
@section('private', '1')
@section('main')
<div class="wide space text">
    @switch($order->status)
        @case(OrderStatus::Active)
            <h1>Thank you, {{ $order->contact_name }}</h1>
            <p>Your payment has arrived and the membership is active. We have sent a confirmation to {{ $order->email }}.</p>
            @break
        @case(OrderStatus::Requested)
            <h1>Thank you, {{ $order->contact_name }}</h1>
            <p>We have your request and will contact you to arrange the payment. Nothing has been charged yet.</p>
            @break
        @case(OrderStatus::Pending)
            <h1>We are waiting for your payment</h1>
            <p>If you have just paid, this can take a minute. <a href="{{ url()->current() }}">Check again</a></p>
            @break
        @default
            <h1>This membership is not active</h1>
            <p>The payment did not go through or the membership was cancelled. Please <a href="{{ route('site.page', 'contact') }}">contact us</a> if you have a question.</p>
    @endswitch
    <dl class="facts">
        <div><dt>Membership</dt><dd>{{ $order->plan_name }}</dd></div>
        <div><dt>Price</dt><dd>{{ Money::show($order->price_pence) }} {{ Money::period($order->billing_type) }}</dd></div>
        <div><dt>Player</dt><dd>{{ $order->name }}</dd></div>
        <div><dt>Order number</dt><dd>{{ $order->code }}</dd></div>
    </dl>
    <p><a class="button line" href="{{ route('site.home') }}">Back to the home page</a></p>
</div>
@endsection
