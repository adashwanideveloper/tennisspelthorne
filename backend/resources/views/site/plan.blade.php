@php
    use App\Enums\BillingType; use App\Models\Membership; use App\Support\Money; use App\Support\SiteLink;
    $today = Membership::today()->toDateString();
    $latest = Membership::today()->addMonths(2)->toDateString();
    $price = Money::show($plan->price_pence).' '.Money::period($plan->billing_type);
@endphp
@extends(App\Support\SiteLink::layout())
@section('title', $plan->name)
@section('main')
@include('site.head', ['title' => $plan->name, 'lead' => $plan->description, 'back' => [SiteLink::to('site.membership'), 'All plans']])
<div class="wide space with-side form-first">
    <aside>
        <section class="summary">
            <p class="price big"><strong>{{ Money::show($plan->price_pence) }}</strong> {{ Money::period($plan->billing_type) }}</p>
            <ul class="ticks">@foreach ($plan->featureList() as $point)<li>{{ $point }}</li>@endforeach</ul>
            @if ($plan->billing_type !== BillingType::OneTime)
                <p class="hint">A rolling membership. You pay in advance and can cancel with one full calendar month's notice. See <a href="{{ route('site.page', 'refund-policy') }}" target="_blank">refunds and cancellation</a>.</p>
            @endif
        </section>
    </aside>

    <section class="card" id="form">
        <h2>Sign up</h2>
        @if (request()->boolean('cancelled'))<p class="notice">You left the payment page. Nothing has been charged.</p>@endif
        @include('site.problems')
        <form method="post" action="{{ SiteLink::to('site.buy', ['plan' => $plan->slug]) }}">
            @csrf
            <div class="part">
                <h3>The player</h3>
                <div class="pair names">
                    @include('site.field', ['name' => 'first_name', 'label' => 'First name', 'example' => 'Anna'])
                    @include('site.field', ['name' => 'last_name', 'label' => 'Last name', 'example' => 'Smith'])
                </div>
                <div class="pair">
                    @include('site.field', ['name' => 'date_of_birth', 'label' => 'Date of birth', 'type' => 'date'])
                    @include('site.field', ['name' => 'school_year', 'label' => 'School year', 'example' => 'Year 4', 'optional' => true])
                </div>
                @include('site.choices', ['name' => 'gender', 'label' => 'Gender', 'options' => ['male' => 'Male', 'female' => 'Female', 'other' => 'Other', 'not_said' => 'Prefer not to say']])
                @include('site.field', ['name' => 'medical', 'label' => 'Any medical conditions', 'type' => 'textarea', 'example' => 'For example: asthma, carries an inhaler', 'hint' => 'If there are no conditions, please enter none.'])
            </div>
            <div class="part">
                <h3>Contact</h3>
                @include('site.field', ['name' => 'guardian_name', 'label' => 'Parent or guardian', 'example' => 'Full name', 'optional' => true, 'hint' => 'Needed if the player is under 18.'])
                @include('site.field', ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'example' => 'name@example.com', 'auto' => 'email'])
                <div class="pair">
                    @include('site.field', ['name' => 'phone', 'label' => 'Mobile phone', 'type' => 'tel', 'example' => '07700 900123', 'auto' => 'tel'])
                    @include('site.field', ['name' => 'home_phone', 'label' => 'Home phone', 'type' => 'tel', 'example' => '01784 555123', 'optional' => true])
                </div>
            </div>
            <div class="part">
                <h3>In an emergency</h3>
                <div class="pair">
                    @include('site.field', ['name' => 'emergency_name', 'label' => 'Who should we call?', 'example' => 'Full name'])
                    @include('site.field', ['name' => 'emergency_phone', 'label' => 'Their phone', 'type' => 'tel', 'example' => '07700 900456'])
                </div>
            </div>
            <div class="part">
                <h3>Start and agreement</h3>
                @include('site.field', ['name' => 'starts_on', 'label' => 'Start date', 'type' => 'date', 'from' => $today, 'until' => $latest, 'value' => $today, 'hint' => 'From today up to two months ahead.'])
                <label class="tick"><input type="checkbox" name="photo_consent" value="1" @checked(old('photo_consent'))> <span>Photos of the player may be used in publicity or advertising for Tennis Focus Academy. (optional)</span></label>
                <label class="tick"><input type="checkbox" name="marketing_consent" value="1" @checked(old('marketing_consent'))> <span>Send me information about events and offers. (optional)</span></label>
                <label class="tick"><input type="checkbox" name="lta_registration" value="1" @checked(old('lta_registration'))> <span>Register the player for the free LTA British Tennis Membership. (optional)</span></label>
                <label class="tick"><input type="checkbox" name="terms" value="1" required @checked(old('terms')) @error('terms') aria-invalid="true" @enderror> <span>I am over 18, or I am the player's parent or legal guardian. I agree to basic first aid and to the player being taken to hospital in an emergency. I agree to the <a href="{{ route('site.page', 'terms') }}" target="_blank">terms and conditions</a>, the <a href="{{ route('site.page', 'refund-policy') }}" target="_blank">refund policy</a> and the <a href="{{ route('site.page', 'privacy-policy') }}" target="_blank">privacy policy</a>.</span></label>
                @error('terms')<p class="error">{{ $message }}</p>@enderror

                @if ($paysOnline)
                    <button class="button">Continue to payment</button>
                    <p class="hint">You pay {{ $price }} by card on the secure page of Stripe. We never see your card number.@if ($isDemo) This is a demo: no money moves.@endif</p>
                @else
                    <button class="button">Sign up</button>
                    <p class="hint">Nothing is charged now. We will contact you to arrange the payment.</p>
                @endif
            </div>
        </form>
    </section>
</div>
@endsection
