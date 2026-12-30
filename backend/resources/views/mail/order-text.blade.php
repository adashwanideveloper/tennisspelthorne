@php use App\Enums\OrderStatus; use App\Support\Money; @endphp
@if ($forClub)
{!! $order->name !!} {{ $order->status === OrderStatus::Active ? 'bought' : 'asked for' }} a membership on the website.
@else
Hello {!! $order->contact_name !!},

{{ $order->status === OrderStatus::Active ? 'Thank you, your payment has arrived and your membership is active.' : 'Thank you for choosing a membership. We will contact you to arrange the payment. Nothing has been charged yet.' }}
@endif

Membership: {!! $order->plan_name !!}
Price: {!! Money::show($order->price_pence) !!} {{ Money::period($order->billing_type) }}
Player: {!! $order->name !!}
Reference: {{ $order->code }}
@if ($forClub)
Phone: {!! $order->phone !!}
Email: {!! $order->email !!}
@else

To change or cancel your membership, reply to this email or read {{ route('site.page', 'refund-policy') }}
@endif
