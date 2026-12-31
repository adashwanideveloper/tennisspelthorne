@php use App\Support\Money; @endphp
{{-- The plans on sale. Each one opens its own page, where it can be bought. --}}
<ul class="plans">
    @foreach ($plans as $plan)
        <li>
            <h3><a href="{{ App\Support\SiteLink::to('site.plan', ['plan' => $plan->slug]) }}">{{ $plan->name }}</a></h3>
            <p class="price"><strong>{{ Money::show($plan->price_pence) }}</strong> {{ Money::period($plan->billing_type) }}</p>
            @if ($full ?? false)
                <ul class="ticks">@foreach ($plan->featureList() as $point)<li>{{ $point }}</li>@endforeach</ul>
            @endif
            <span class="button line" aria-hidden="true">See this plan</span>
        </li>
    @endforeach
</ul>
