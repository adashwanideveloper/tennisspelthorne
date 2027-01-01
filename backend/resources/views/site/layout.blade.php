{{-- `plain`: the pages for a payment, which the app also opens. Only the logo, the phone number and the legal pages around them. --}}
@php
    $plain ??= false;
    $club = config('club.name');
    $contact = App\Models\Setting::contact();
    $menu = [['site.home', 'Home', []], ['site.coaching', 'Group coaching', []], ['site.classes', 'Timetable', []], ['site.membership', 'Membership', []], ['site.page', 'About us', ['about']], ['site.page', 'Contact', ['contact']]];
    $here = url()->current();
    // Changes when the file changes, so browsers never show an old design.
    $css = asset('site/site.css').'?v='.filemtime(public_path('site/site.css'));
@endphp
<!doctype html>
<html lang="en-GB">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@hasSection('title')@yield('title') | {{ $club }}@else{{ $club }}, Ashford and Staines @endif</title>
    <meta name="description" content="@yield('description', 'Tennis and pickleball in Ashford and Staines for tots, juniors and adults. Book a free session or choose a monthly membership.')">
    @hasSection('private')<meta name="robots" content="noindex">@else<link rel="canonical" href="{{ $here }}">@endif

    <meta property="og:title" content="@yield('title', $club)">
    <meta property="og:image" content="{{ asset('site/img/hero.jpg') }}">
    <meta name="theme-color" content="#0069A8">
    <link rel="icon" href="{{ asset('brand/favicon.png') }}" type="image/png">
    <link rel="apple-touch-icon" href="{{ asset('brand/touch-icon.png') }}">
    <link rel="preload" href="{{ asset('site/archivo.woff2') }}" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="{{ $css }}">
    <noscript><style>.menu { display: grid !important; position: static !important; } .menu-button { display: none !important; }</style></noscript>
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
@unless ($plain)
<div class="bar" role="region" aria-label="Contact">
    <div class="wide">
        <a href="{{ route('site.page', 'contact') }}">@include('site.icon', ['name' => 'pin'])Ashford and Staines-upon-Thames</a>
        @if ($contact['phone'])<a href="tel:{{ $contact['phone'] }}">@include('site.icon', ['name' => 'phone']){{ App\Support\Phone::show($contact['phone']) }}</a>@endif
        <a class="end" href="{{ route('site.home') }}#app">@include('site.icon', ['name' => 'mobile'])Already a player? Log in to our app</a>
    </div>
</div>
@endunless
<header class="top">
    <div class="wide">
        <a class="home" href="{{ route('site.home') }}"><img class="logo" src="{{ asset('brand/logo.png') }}" alt="{{ $club }}" height="64"></a>
        @if ($plain)
        @if ($contact['phone'])<a class="call" href="tel:{{ $contact['phone'] }}">@include('site.icon', ['name' => 'phone']){{ App\Support\Phone::show($contact['phone']) }}</a>@endif
        @else
        <nav class="menu" id="menu" aria-label="Main">
            @foreach ($menu as [$name, $label, $values])
                <a href="{{ route($name, $values) }}" @class(['phones' => $name === 'site.home']) @if (route($name, $values) === $here) aria-current="page" @endif>{{ $label }}</a>
            @endforeach
            <a href="{{ config('site.booking_url') }}">Courts</a>
            <a class="phones" href="{{ route('site.home') }}#app">Already a player? Our app</a>
        </nav>
        <a class="button" href="{{ route('site.book') }}" aria-label="Book a free session"><span class="long">Book a free session</span><span class="short">Free session</span></a>
        <button class="menu-button" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">@include('site.icon', ['name' => 'menu', 'class' => 'shut'])@include('site.icon', ['name' => 'close', 'class' => 'opened'])</button>
        @endif
    </div>
</header>

<main id="main">@yield('main')</main>

<footer class="bottom">
    <div class="wide">
        @unless ($plain)
        <div class="columns">
            <div class="about">
                <p class="name">{{ $club }}</p>
                <p>The centre is run by {{ config('site.company') }}. Coaching is provided by Tennis Focus Academy.</p>
                <p><a class="button lime" href="{{ route('site.book') }}">Book a free session</a></p>
            </div>
            <nav aria-labelledby="foot-play">
                <h2 id="foot-play">Play</h2>
                <ul>
                    <li><a href="{{ route('site.book') }}">Free sessions</a></li>
                    <li><a href="{{ route('site.coaching') }}">Group coaching</a></li>
                    <li><a href="{{ route('site.classes') }}">Timetable</a></li>
                    <li><a href="{{ route('site.membership') }}">Membership</a></li>
                    <li><a href="{{ config('site.booking_url') }}">Book a court</a></li>
                </ul>
            </nav>
            <nav aria-labelledby="foot-club">
                <h2 id="foot-club">Club</h2>
                <ul>
                    <li><a href="{{ route('site.page', 'about') }}">About us</a></li>
                    <li><a href="{{ route('site.page', 'contact') }}">Contact</a></li>
                    <li><a href="{{ route('site.home') }}#app">Our app</a></li>
                    @foreach (config('site.social') as $name => $link)<li><a href="{{ $link }}">{{ $name }}</a></li>@endforeach
                </ul>
            </nav>
            <div>
                <h2>Find us</h2>
                <address>{{ $contact['address'] }}</address>
                <p>
                    @if ($contact['phone'])<a href="tel:{{ $contact['phone'] }}">{{ App\Support\Phone::show($contact['phone']) }}</a><br>@endif
                    @if ($contact['email'])<a href="mailto:{{ $contact['email'] }}">{{ $contact['email'] }}</a>@endif
                </p>
            </div>
        </div>
        @endunless
        <div class="legal">
            <p>&copy; {{ now()->year }} {{ config('site.company') }}</p>
            <ul>
                <li><a href="{{ route('site.page', 'terms') }}">Terms and conditions</a></li>
                <li><a href="{{ route('site.page', 'privacy-policy') }}">Privacy policy</a></li>
                <li><a href="{{ route('site.page', 'refund-policy') }}">Refunds and cancellation</a></li>
                <li><a href="{{ route('site.delete-account') }}">Delete your account</a></li>
            </ul>
        </div>
    </div>
</footer>
@include('site.scripts')
</body>
</html>
