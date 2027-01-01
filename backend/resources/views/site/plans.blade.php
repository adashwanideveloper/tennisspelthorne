@php use App\Support\Money; use App\Support\SiteLink; @endphp
{{-- The plans on sale. Each one opens its own page, where it can be bought. --}}
<ul class="plans">
    @foreach ($plans as $plan)
        @php($points = $plan->featureList())
        <li>
            <h2><a href="{{ SiteLink::to('site.plan', ['plan' => $plan->slug]) }}">{{ $plan->name }}</a></h2>
            <p class="price"><strong>{{ Money::show($plan->price_pence) }}</strong> {{ Money::period($plan->billing_type) }}</p>
            <ul class="ticks">@foreach ($points as $point)<li>{{ $point }}</li>@endforeach</ul>
            @if (count($points) > 4)<p class="more">and {{ count($points) - 3 }} more</p>@endif
            <span class="button line" aria-hidden="true">Choose this plan</span>
        </li>
    @endforeach
    <li class="first">
        <h2>Not sure yet?</h2>
        <p>Try a free session first. Meet the coach and see which plan suits you.</p>
        <a class="button lime" href="{{ SiteLink::to('site.book') }}">Book a free session</a>
    </li>
</ul>
