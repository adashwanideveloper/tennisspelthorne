@php use App\Support\Money; use App\Support\SiteLink; @endphp
@extends(App\Support\SiteLink::layout())
@section('title', 'Your booking')
@section('private', '1')
@section('main')
<div class="result-page">
    <section class="result">
        @if ($booking->is_live)
            @include('site.icon', ['name' => 'done', 'class' => 'mark'])
            <h1>{{ $booking->player->first_name }} is booked</h1>
            <p>We have sent a confirmation to your email address.</p>
        @else
            @include('site.icon', ['name' => 'alert', 'class' => 'mark off'])
            <h1>This booking is cancelled</h1>
            <p>You are welcome to choose another date.</p>
        @endif
        <dl class="facts">
            <div><dt>When</dt><dd>{{ $booking->session->localStart()->format('l j F Y') }}, {{ $booking->session->times() }}</dd></div>
            <div><dt>Where</dt><dd>{{ $booking->session->location->name }}@if ($booking->session->location->address)<br>{{ $booking->session->location->address }}@endif</dd></div>
            <div><dt>Session</dt><dd>{{ $booking->session->programme->name }}</dd></div>
            <div><dt>Player</dt><dd>{{ $booking->player->name }}</dd></div>
            <div><dt>Booking ID</dt><dd>{{ $booking->code }}</dd></div>
            @if ($booking->price_pence > 0)<div><dt>Price</dt><dd>{{ Money::show($booking->price_pence) }}{{ $booking->paid_at ? ', paid' : '' }}</dd></div>@endif
        </dl>
        @if ($payment)
            <p><a class="button" href="{{ route('site.payment.open', $payment->token) }}" target="_top">Pay {{ Money::show($booking->price_pence) }} now</a></p>
            <p class="hint">You can also pay later in the app or at the club.</p>
        @elseif ($booking->owesPayment())
            <p>Please pay {{ Money::show($booking->price_pence) }} at the club.</p>
        @endif
        @unless ($booking->is_live)
            <p><a class="button" href="{{ SiteLink::to('site.book') }}">See the free sessions</a></p>
        @endunless
    </section>
    @if ($booking->is_live)
        @include('site.players', ['title' => 'See it in our app', 'text' => 'From now on, see and change your bookings in our app.'])
    @endif
</div>
@endsection
