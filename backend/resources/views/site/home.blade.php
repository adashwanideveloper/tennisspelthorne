@extends('site.layout')
@section('main')
<section class="hero">
    <div class="words">
        <h1>Tennis for everyone in Ashford and Staines</h1>
        <p>A fantastic way to have fun, get fit and meet new people. Lessons for every age and level with qualified LTA/PTR coaches.</p>
        <p class="buttons"><a class="button lime" href="{{ route('site.coaching') }}#free-session">Book a free session</a> <a class="button clear" href="{{ route('site.membership') }}">See memberships</a></p>
    </div>
    <img src="{{ asset('site/img/hero-small.jpg') }}?v=2" srcset="{{ asset('site/img/hero-small.jpg') }}?v=2 1200w, {{ asset('site/img/hero.jpg') }}?v=2 2400w" sizes="(min-width: 900px) 75vw, 100vw" alt="A smiling girl holding a racket and a tennis ball" width="2400" height="1600" fetchpriority="high">
</section>

<section class="wide space">
    <h2>Find your group</h2>
    <div class="groups">
        @foreach ([['Tots tennis', 'tots', 'Ages 3 and 4', 'First steps with a ball and a racket.'], ['Junior tennis', 'juniors', 'Ages 5 to 16', 'Something for children of all ages and abilities, in term time and school holidays.'], ['Adult tennis', 'adults', 'Beginners to experienced', 'Reach your potential whilst having fun.'], ['Pickleball', 'pickleball', 'All ages and abilities', 'Easy to learn, fun to play and very social.']] as [$name, $image, $who, $text])
            <a href="{{ route('site.coaching', ['programme' => $name]) }}#free-session">
                <img src="{{ asset("site/img/{$image}.jpg") }}?v=2" alt="" loading="lazy" width="1200" height="800">
                <h3>{{ $name }}</h3>
                <p>{{ $who }}</p>
                <p class="quiet">{{ $text }}</p>
            </a>
        @endforeach
    </div>
</section>

@if ($plans->isNotEmpty())
<section class="tint">
    <div class="wide space">
        <h2>Monthly memberships</h2>
        <p class="lead">There is a plan to suit you, whether you've played lots or not at all. Book the days that suit you each week.</p>
        @include('site.plans')
    </div>
</section>
@endif

<section class="wide space split">
    <img src="{{ asset('site/img/coaching.jpg') }}?v=2" alt="A girl lying on court behind a row of tennis balls" loading="lazy" width="1900" height="1308">
    <div class="text">
        <h2>About the club</h2>
        <p>We are a leading tennis centre and professional tennis coaching team based in Ashford near Staines, Middlesex.</p>
        <p>We believe tennis should be enjoyed by everyone, irrespective of age, ability and background. No silly all white rules, politics or committees.</p>
        <p>Coaching is provided by Tennis Focus Academy. All coaches are fully qualified and DBS checked. After tennis, or while you wait as a parent, relax in our coffee shop overlooking the courts.</p>
        <p><a href="{{ route('site.page', 'about') }}">More about us</a></p>
    </div>
</section>

<section class="wide quotes" aria-label="Google reviews">
    @foreach (['Great coaching with inclusive atmosphere.', 'Great place to come and relax while you watch your children play tennis. Friendly atmosphere.', 'Nice place to play tennis, we are as beginners enjoying playing there.'] as $quote)
        <figure><blockquote>{{ $quote }}</blockquote><figcaption>Google review</figcaption></figure>
    @endforeach
</section>
@endsection
