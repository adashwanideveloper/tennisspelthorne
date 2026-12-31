@php use App\Support\Money; use App\Support\SiteLink; $class = $session->programme; $action = SiteLink::to('site.book.store', ['session' => $session->id]); $onlyMembers = $class->open_to === 'members'; @endphp
@extends(App\Support\SiteLink::layout())
@section('title', $class->name)
@section('private', '1')
@section('main')
<div class="wide space beside">
    <article class="text">
        <p><a href="{{ SiteLink::to('site.book', ['kind' => $class->kind->value, 'day' => $session->held_on->format('Y-m-d')]) }}">All sessions</a></p>
        <h1>{{ $class->name }}</h1>
        @if ($class->description)<p>{{ $class->description }}</p>@endif
        <dl class="facts">
            <div><dt>When</dt><dd>{{ $session->localStart()->format('l j F Y') }}, {{ $session->times() }}</dd></div>
            <div><dt>Where</dt><dd>{{ $session->location->name }}@if ($session->location->address)<br>{{ $session->location->address }}@endif</dd></div>
            <div><dt>For</dt><dd>{{ $class->ages() }}, {{ $class->level->label() }}</dd></div>
            @if ($session->coach)<div><dt>Coach</dt><dd>{{ $session->coach->user->name }}</dd></div>@endif
            <div><dt>Price</dt><dd>
                @if ($onlyMembers) Included in the membership
                @elseif ($session->nextPrice() > 0) {{ Money::show($session->nextPrice()) }}{{ $class->isTrial() ? '' : ' for guests, included for members' }}
                @else Free
                @endif
            </dd></div>
            <div><dt>Places</dt><dd>{{ $session->seatsLeft() }} left</dd></div>
        </dl>
    </article>

    <section class="card" id="form">
        @if ($players !== null)
            <h2>Who will play?</h2>
            @include('site.problems')
            @if ($players->isEmpty())
                <p class="notice">There is no player on this account yet. Please add your child in the app first.</p>
            @else
                <form method="post" action="{{ $action }}">
                    @csrf
                    <input type="hidden" name="step" value="book"><input type="hidden" name="pass" value="{{ $pass }}">
                    <fieldset class="field people">
                        <legend class="skip">Player</legend>
                        @foreach ($players as $player)
                            <label @class(['off' => $player['problem']])>
                                <input type="radio" name="player_id" value="{{ $player['id'] }}" required @disabled($player['problem']) @checked($players->whereNull('problem')->count() === 1 && ! $player['problem'])>
                                <span><strong>{{ $player['name'] }}</strong>{{ $player['problem'] ?? ($player['price'] > 0 ? Money::show($player['price']) : ($class->isTrial() ? 'Free' : 'Included in the membership')) }}</span>
                            </label>
                        @endforeach
                        @error('player_id')<p class="error">{{ $message }}</p>@enderror
                    </fieldset>
                    <button class="button" @disabled($players->every(fn ($player) => $player['problem']))>Book this session</button>
                </form>
            @endif
        @else
            <h2>Book this session</h2>
            @unless ($onlyMembers)
                <nav class="tabs" aria-label="Your account">
                    @foreach (['new' => 'I am new here', 'member' => 'I have an account'] as $key => $label)
                        <a href="{{ SiteLink::to('site.book.session', ['session' => $session->id, 'as' => $key]) }}" @if ($as === $key) aria-current="true" @endif>{{ $label }}</a>
                    @endforeach
                </nav>
            @endunless
            @include('site.problems')

            @if ($as === 'member')
                @if ($sent)
                    <p class="notice good" role="status">{{ $sent }}</p>
                    <form method="post" action="{{ $action }}">
                        @csrf
                        <input type="hidden" name="step" value="verify"><input type="hidden" name="login" value="{{ request('login') }}">
                        @include('site.field', ['name' => 'code', 'label' => 'Six-digit code', 'type' => 'code', 'example' => '123456', 'auto' => 'one-time-code'])
                        <button class="button">Continue</button>
                    </form>
                    <form method="post" action="{{ $action }}">
                        @csrf
                        <input type="hidden" name="step" value="code"><input type="hidden" name="login" value="{{ request('login') }}">
                        <button class="button line">Send a new code</button>
                    </form>
                @else
                    <p class="quiet">{{ $onlyMembers ? 'This class is for members. ' : '' }}We send a code to your email address. You need no password.</p>
                    <form method="post" action="{{ $action }}">
                        @csrf
                        <input type="hidden" name="step" value="code">
                        @include('site.field', ['name' => 'login', 'label' => 'Email or mobile of your account', 'example' => 'name@example.com', 'auto' => 'email'])
                        <button class="button">Send me a code</button>
                    </form>
                    @if ($onlyMembers)<p class="hint">Not a member yet? <a href="{{ SiteLink::to('site.membership') }}">See our plans</a>.</p>@endif
                @endif
            @else
                <form method="post" action="{{ $action }}">
                    @csrf
                    <input type="hidden" name="step" value="new">
                    @include('site.choices', ['name' => 'for', 'label' => 'Who will play?', 'options' => ['child' => 'My child', 'me' => 'Me'], 'value' => $class->age_min >= 16 ? 'me' : 'child'])
                    <div class="pair">
                        @include('site.field', ['name' => 'first_name', 'label' => 'Your first name', 'example' => 'Karen', 'auto' => 'given-name'])
                        @include('site.field', ['name' => 'last_name', 'label' => 'Your last name', 'example' => 'Smith', 'auto' => 'family-name'])
                    </div>
                    @include('site.field', ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'example' => 'name@example.com', 'auto' => 'email'])
                    @include('site.field', ['name' => 'phone', 'label' => 'Mobile phone', 'type' => 'tel', 'example' => '07700 900123', 'auto' => 'tel'])
                    <div class="pair" data-child>
                        @include('site.field', ['name' => 'child_first_name', 'label' => "Child's first name", 'example' => 'Anna', 'optional' => false])
                        @include('site.field', ['name' => 'child_last_name', 'label' => "Child's last name", 'example' => 'Smith', 'optional' => false])
                    </div>
                    @include('site.field', ['name' => 'date_of_birth', 'label' => 'Date of birth of the player', 'type' => 'date'])
                    @include('site.choices', ['name' => 'gender', 'label' => 'Gender of the player', 'options' => ['male' => 'Male', 'female' => 'Female', 'other' => 'Other', 'not_said' => 'Prefer not to say']])
                    <div class="pair">
                        @include('site.field', ['name' => 'emergency_name', 'label' => 'Emergency contact name', 'example' => 'Full name'])
                        @include('site.field', ['name' => 'emergency_phone', 'label' => 'Emergency contact phone', 'type' => 'tel', 'example' => '07700 900456'])
                    </div>
                    @include('site.field', ['name' => 'experience', 'label' => 'Playing experience', 'example' => 'For example: school club for one year', 'optional' => true])
                    <label class="tick"><input type="checkbox" name="terms" value="1" required @checked(old('terms')) @error('terms') aria-invalid="true" @enderror> <span>I am over 18 and agree to the <a href="{{ route('site.page', 'terms') }}" target="_blank">terms and conditions</a> and the <a href="{{ route('site.page', 'privacy-policy') }}" target="_blank">privacy policy</a>.</span></label>
                    @error('terms')<p class="error">{{ $message }}</p>@enderror
                    <button class="button">Book this session</button>
                    <p class="hint">We also make an account for you, so you can see and change the booking in our app.</p>
                </form>
            @endif
        @endif
    </section>
</div>
@endsection
