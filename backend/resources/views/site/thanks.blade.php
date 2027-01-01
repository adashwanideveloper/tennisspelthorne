@php use App\Enums\OrderStatus; use App\Support\Money; @endphp
@extends(App\Support\SiteLink::layout())
@section('title', 'Your membership')
@section('private', '1')
@section('main')
<div class="result-page">
    <section class="result">
        @switch($order->status)
            @case(OrderStatus::Active)
                @include('site.icon', ['name' => 'done', 'class' => 'mark'])
                <h1>Thank you, {{ $order->contact_name }}</h1>
                <p>Your payment has arrived and the membership is active. We have sent a confirmation to {{ $order->email }}.</p>
                @break
            @case(OrderStatus::Requested)
                @include('site.icon', ['name' => 'done', 'class' => 'mark'])
                <h1>Thank you, {{ $order->contact_name }}</h1>
                <p>We have your request and will contact you to arrange the payment. Nothing has been charged yet.</p>
                @break
            @case(OrderStatus::Pending)
                @include('site.icon', ['name' => 'card', 'class' => 'mark'])
                <h1>One step left: the payment</h1>
                <p>The membership starts when your payment has arrived. If you have just paid, this can take a minute. <a href="{{ url()->full() }}">Check again</a></p>
                @if ($order->payment)<p><a class="button" href="{{ route('site.payment.open', $order->payment->token) }}" target="_top">Go to the payment</a></p>@endif
                @break
            @case(OrderStatus::PaymentFailed)
                @include('site.icon', ['name' => 'alert', 'class' => 'mark bad'])
                <h1>The payment did not work</h1>
                <p>Nothing was charged. Please try again with this or another card.</p>
                @if ($order->payment)<p><a class="button" href="{{ route('site.payment.open', $order->payment->token) }}" target="_top">Try again</a></p>@endif
                @break
            @default
                @include('site.icon', ['name' => 'alert', 'class' => 'mark off'])
                <h1>This membership is not active</h1>
                <p>The payment did not go through or the membership was cancelled. Please <a href="{{ route('site.page', 'contact') }}" target="_top">contact us</a> if you have a question.</p>
        @endswitch
        <dl class="facts">
            <div><dt>Membership</dt><dd>{{ $order->plan_name }}</dd></div>
            <div><dt>Price</dt><dd>{{ Money::show($order->price_pence) }} {{ Money::period($order->billing_type) }}</dd></div>
            <div><dt>Player</dt><dd>{{ $order->name }}</dd></div>
            @if ($order->player?->membership)
                <div><dt>Membership ID</dt><dd>{{ $order->player->membership->code }}</dd></div>
                <div><dt>Paid until</dt><dd>{{ $order->player->membership->ends_on->format('j F Y') }}</dd></div>
            @endif
            <div><dt>Order number</dt><dd>{{ $order->code }}</dd></div>
        </dl>
        @if ($order->payment?->paid_at)
            <p><a class="button line" href="{{ route('site.payment', $order->payment->token) }}" target="_top">Open the receipt</a></p>
        @endif
    </section>
    @if ($order->status === OrderStatus::Active)
        @include('site.players', ['title' => 'Now book your classes', 'text' => 'See the membership and book your classes in our app.'])
    @endif
</div>
@endsection
