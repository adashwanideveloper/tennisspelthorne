@php use App\Support\Money; use App\Support\SiteLink; $trial = $session->programme; @endphp
@extends(App\Support\SiteLink::layout())
@section('title', $trial->name)
@section('private', '1')
@section('main')
@include('site.head', ['title' => $trial->name, 'lead' => $trial->description, 'back' => [SiteLink::to('site.book'), 'All free sessions']])
<div class="wide space with-side form-first">
    <aside>
        <section class="summary">
            <div class="row-head">@include('site.date', ['when' => $session->localStart()])<div><h2>{{ $session->localStart()->format('l j F') }}</h2><p>{{ $session->times() }}</p></div></div>
            <dl>
                <div><dt>@include('site.icon', ['name' => 'pin'])<span class="unseen">Where</span></dt><dd>{{ $session->location->name }}@if ($session->location->address)<small>{{ $session->location->address }}</small>@endif</dd></div>
                <div><dt>@include('site.icon', ['name' => 'users'])<span class="unseen">For</span></dt><dd>{{ $trial->ages() }}</dd></div>
                @if ($session->coach)<div><dt>@include('site.icon', ['name' => 'coach'])<span class="unseen">Coach</span></dt><dd>{{ $session->coach->user->name }}</dd></div>@endif
                <div><dt>@include('site.icon', ['name' => 'card'])<span class="unseen">Price</span></dt><dd>{{ $session->nextPrice() > 0 ? Money::show($session->nextPrice()) : 'Free' }}<small>{{ $session->nextPrice() > 0 && $trial->free_places ? 'The free places are taken. ' : '' }}{{ $session->placesLeft() }}</small></dd></div>
            </dl>
        </section>
    </aside>

    <section class="card" id="form">
        <h2>Your details</h2>
        <p class="quiet">For new players. Are you registered already? Then <a href="{{ route('site.home') }}#app" target="_top">book in our app</a>.</p>
        @include('site.problems')
        <form method="post" action="{{ SiteLink::to('site.book.store', ['session' => $session->id]) }}">
            @csrf
            <div class="part">
                <h3>Who will play?</h3>
                @include('site.choices', ['name' => 'for', 'label' => 'I am booking for', 'options' => ['child' => 'My child', 'me' => 'Myself'], 'value' => $trial->age_min >= 16 ? 'me' : 'child'])
                <div class="pair names" data-child>
                    @include('site.field', ['name' => 'child_first_name', 'label' => "Child's first name", 'example' => 'Anna'])
                    @include('site.field', ['name' => 'child_last_name', 'label' => "Child's last name", 'example' => 'Smith'])
                </div>
                <div class="pair">
                    @include('site.field', ['name' => 'date_of_birth', 'label' => 'Date of birth of the player', 'type' => 'date'])
                    @include('site.field', ['name' => 'experience', 'label' => 'Playing experience', 'example' => 'None, or school club', 'optional' => true])
                </div>
                @include('site.choices', ['name' => 'gender', 'label' => 'Gender of the player', 'options' => ['male' => 'Male', 'female' => 'Female', 'other' => 'Other', 'not_said' => 'Prefer not to say']])
            </div>
            <div class="part">
                <h3>You</h3>
                <div class="pair names">
                    @include('site.field', ['name' => 'first_name', 'label' => 'Your first name', 'example' => 'Karen', 'auto' => 'given-name'])
                    @include('site.field', ['name' => 'last_name', 'label' => 'Your last name', 'example' => 'Smith', 'auto' => 'family-name'])
                </div>
                <div class="pair">
                    @include('site.field', ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'example' => 'name@example.com', 'auto' => 'email'])
                    @include('site.field', ['name' => 'phone', 'label' => 'Mobile phone', 'type' => 'tel', 'example' => '07700 900123', 'auto' => 'tel'])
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
                <label class="tick"><input type="checkbox" name="terms" value="1" required @checked(old('terms')) @error('terms') aria-invalid="true" @enderror> <span>I am over 18 and agree to the <a href="{{ route('site.page', 'terms') }}" target="_blank">terms and conditions</a> and the <a href="{{ route('site.page', 'privacy-policy') }}" target="_blank">privacy policy</a>.</span></label>
                @error('terms')<p class="error">{{ $message }}</p>@enderror
                <button class="button">Book this session</button>
                <p class="hint">We also make an account for you, so you can see and change the booking in our app.</p>
            </div>
        </form>
    </section>
</div>
@endsection
