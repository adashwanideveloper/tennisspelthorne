@php use App\Support\Money; @endphp
@extends(App\Support\SiteLink::layout())
@section('title', 'Your booking')
@section('private', '1')
@section('main')
<div class="wide space text">
    @if ($booking->is_live)
        <h1>{{ $booking->player->first_name }} is booked</h1>
        <p>We have sent a confirmation to your email address. See or change the booking in our app: choose "Log in with a code" and enter your email.</p>
    @else
        <h1>This booking is cancelled</h1>
        <p>You are welcome to choose another date.</p>
    @endif
    <dl class="facts">
        <div><dt>Booking ID</dt><dd>{{ $booking->code }}</dd></div>
        <div><dt>Player</dt><dd>{{ $booking->player->name }}</dd></div>
        <div><dt>Session</dt><dd>{{ $booking->session->programme->name }}</dd></div>
        <div><dt>When</dt><dd>{{ $booking->session->localStart()->format('l j F Y') }}, {{ $booking->session->times() }}</dd></div>
        <div><dt>Where</dt><dd>{{ $booking->session->location->name }}</dd></div>
        @if ($booking->price_pence > 0)<div><dt>Price</dt><dd>{{ Money::show($booking->price_pence) }}{{ $booking->paid_at ? ', paid' : '' }}</dd></div>@endif
    </dl>
    @if ($payment)
        <p><a class="button" href="{{ route('site.payment.open', $payment->token) }}" target="_top">Pay {{ Money::show($booking->price_pence) }} now</a></p>
        <p class="hint">You can also pay later in the app or at the club.</p>
    @elseif ($booking->owesPayment())
        <p>Please pay {{ Money::show($booking->price_pence) }} at the club.</p>
    @endif
    <p><a class="button line" href="{{ App\Support\SiteLink::to('site.book') }}">See other sessions</a></p>
</div>
@endsection
