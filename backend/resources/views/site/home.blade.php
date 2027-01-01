@php
    use App\Support\Money;

    $groups = [
        'tots' => ['Tots tennis', 'Ages 3 and 4', 'First steps with a ball and a racket.'],
        'juniors' => ['Junior tennis', 'Ages 5 to 16', 'For all abilities, in term time and school holidays.'],
        'adults' => ['Adult tennis', 'Beginners to experienced', 'Reach your potential whilst having fun.'],
        'pickleball' => ['Pickleball', 'All ages and abilities', 'Easy to learn, fun to play and very social.'],
    ];
@endphp
@extends('site.layout')
@section('main')
<section class="hero">
    <div class="words">
        <h1>Tennis for everyone in Ashford and Staines</h1>
        <p>A fantastic way to have fun, get fit and meet new people. Lessons for every age and level with qualified LTA/PTR coaches.</p>
        <p class="buttons"><a class="button lime" href="{{ route('site.book') }}">Book a free session</a><a class="button clear" href="{{ route('site.membership') }}">Memberships</a></p>
    </div>
    <img src="{{ asset('site/img/hero-small.jpg') }}?v=2" srcset="{{ asset('site/img/hero-small.jpg') }}?v=2 1200w, {{ asset('site/img/hero.jpg') }}?v=2 2400w" sizes="(min-width: 1000px) 75vw, 100vw" alt="A smiling girl holding a racket and a tennis ball" width="2400" height="1600" fetchpriority="high">
</section>

@if ($sessions->isNotEmpty())
<section class="wide" aria-labelledby="next">
    <div class="next">
        <div class="row-head"><h2 id="next">Next free sessions</h2><a href="{{ route('site.book') }}">See all dates</a></div>
        <ul>
            @foreach ($sessions as $session)
                <li>
                    @include('site.date', ['when' => $session->localStart()])
                    <div>
                        <h3><a href="{{ route('site.book.session', $session) }}">{{ $session->programme->name }}</a></h3>
                        <p>{{ $session->localStart()->format('l') }} at {{ $session->localStart()->format('H:i') }}</p>
                        <p>{{ $session->location->name }}</p>
                        <p class="left">{{ $session->placesLeft() }}</p>
                    </div>
                </li>
            @endforeach
        </ul>
    </div>
</section>
@endif

<section class="wide space">
    <h2>Find your group</h2>
    <ul class="groups">
        @foreach ($groups as $key => [$name, $who, $text])
            <li>
                <img src="{{ asset("site/img/{$key}.jpg") }}?v=2" alt="" loading="lazy" width="1200" height="800">
                <div>
                    <h3><a href="{{ route('site.book', ['group' => $key]) }}">{{ $name }}</a></h3>
                    <p>{{ $who }}</p>
                    <p class="quiet">{{ $text }}</p>
                </div>
                @include('site.icon', ['name' => 'arrow'])
            </li>
        @endforeach
    </ul>
</section>

<section class="tint">
    <div class="wide space">
        <h2>How to start</h2>
        <ol class="steps">
            <li><h3>Book a free session</h3><p>New players choose a date on this website. You need no account and no app.</p></li>
            <li><h3>Come and play</h3><p>Meet the coach, try a session and hear which group suits you.</p></li>
            <li><h3>Join us</h3><p>Choose a membership. From then on you book your classes in our app.</p></li>
        </ol>
    </div>
</section>

@if ($plans->isNotEmpty())
<section class="wide space plans-short">
    <div>
        <h2>Monthly memberships</h2>
        <p class="lead">There is a plan to suit you, whether you've played lots or not at all. Book the days that suit you each week.</p>
        <p><a class="button line" href="{{ route('site.membership') }}">Compare the plans</a></p>
    </div>
    <ul class="price-list">
        @foreach ($plans as $plan)
            <li>
                <div><h3><a href="{{ route('site.plan', $plan->slug) }}">{{ $plan->name }}</a></h3><p>{{ $plan->featureList()[0] ?? '' }}</p></div>
                <p class="price"><strong>{{ Money::show($plan->price_pence) }}</strong> {{ Money::period($plan->billing_type) }}</p>
                @include('site.icon', ['name' => 'chevron'])
            </li>
        @endforeach
    </ul>
</section>
@endif

<section class="app" id="app">
    <div class="wide">
        <div class="words">
            <h2>Already a player? Everything is in our app</h2>
            <ul class="points">
                @foreach (['calendar' => 'Book, move or cancel your classes', 'award' => 'See what the coach says after a trial', 'card' => 'Your membership card, payments and receipts', 'users' => 'One login for the whole family'] as $icon => $text)
                    <li>@include('site.icon', ['name' => $icon]){{ $text }}</li>
                @endforeach
            </ul>
            <p>To log in, choose "Log in with a code" and enter the email or mobile you gave us. You need no password.</p>
            @include('site.store-links', ['look' => 'lime'])
        </div>
        <div class="phone"><img src="{{ asset('site/img/app.jpg') }}?v={{ filemtime(public_path('site/img/app.jpg')) }}" alt="The start page of the app with the next class of a player" loading="lazy" width="780" height="1688"></div>
    </div>
</section>

<section class="wide space split">
    <img src="{{ asset('site/img/coaching.jpg') }}?v=2" alt="A girl lying on court behind a row of tennis balls" loading="lazy" width="1900" height="1308">
    <div class="text">
        <h2>About the club</h2>
        <p>We are a leading tennis centre and professional tennis coaching team based in Ashford near Staines, Middlesex. We believe tennis should be enjoyed by everyone, irrespective of age, ability and background. No silly all white rules, politics or committees.</p>
        <ul class="points">
            <li>@include('site.icon', ['name' => 'award'])Qualified LTA/PTR coaches from Tennis Focus Academy</li>
            <li>@include('site.icon', ['name' => 'shield'])All coaches are DBS checked</li>
            <li>@include('site.icon', ['name' => 'coffee'])A coffee shop overlooking the courts</li>
        </ul>
        <p><a class="button line" href="{{ route('site.page', 'about') }}">More about us</a></p>
    </div>
</section>

@if ($places->isNotEmpty())
<section class="wide">
    <h2>Where we play</h2>
    @include('site.places')
</section>
@endif

<section class="wide space">
    <h2>What players say</h2>
    <div class="quotes">
        @foreach (['Great coaching with inclusive atmosphere.', 'Great place to come and relax while you watch your children play tennis. Friendly atmosphere.', 'Nice place to play tennis, we are as beginners enjoying playing there.'] as $quote)
            <figure><blockquote>{{ $quote }}</blockquote><figcaption>Google review</figcaption></figure>
        @endforeach
    </div>
</section>
@endsection
