@php use App\Enums\OrderStatus; use App\Support\Money; @endphp
@extends('mail.layout')
@section('body')
@if ($forClub)
<p style="margin:0 0 16px">{{ $order->name }} {{ $order->status === OrderStatus::Active ? 'bought' : 'asked for' }} a membership on the website.</p>
@else
<p style="margin:0 0 16px">Hello {{ $order->contact_name }},</p>
<p style="margin:0 0 16px">{{ $order->status === OrderStatus::Active ? 'Thank you, your payment has arrived and your membership is active.' : 'Thank you for choosing a membership. We will contact you to arrange the payment. Nothing has been charged yet.' }}</p>
@endif
<p style="margin:0">Membership: {{ $order->plan_name }}<br>
Price: {{ Money::show($order->price_pence) }} {{ Money::period($order->billing_type) }}<br>
Player: {{ $order->name }}<br>
Reference: {{ $order->code }}
@if ($forClub)<br>Phone: {{ $order->phone }}<br>Email: {{ $order->email }}@endif</p>
@unless ($forClub)<p style="margin:16px 0 0">To change or cancel your membership, reply to this email or see the <a href="{{ route('site.page', 'refund-policy') }}">refund and cancellation policy</a>.</p>@endunless
@endsection
