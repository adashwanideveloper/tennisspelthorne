@php use App\Support\Money; @endphp
@extends('site.layout', ['plain' => true])
@section('title', 'Demo payment')
@section('private', '1')
@section('main')
<div class="result-page">
    <section class="result">
        <p class="notice"><strong>Demo payment. No money moves.</strong> Customers will see the secure page of Stripe here, as soon as the club's Stripe keys are set up.</p>
        <h1 class="price big"><strong>{{ Money::show($payment->amount_pence) }}</strong></h1>
        <p>{{ $payment->description }}</p>
        <form method="post" action="{{ route('site.demo-payment', ['payment' => $payment->token, 'back' => $back, 'cancel' => $cancel]) }}">
            @csrf
            <button class="button" name="result" value="paid">Pretend the card works</button>
            <button class="button line" name="result" value="failed">Pretend the card is refused</button>
        </form>
        <p class="hint"><a href="{{ $cancel }}">Go back without paying</a></p>
    </section>
</div>
@endsection
