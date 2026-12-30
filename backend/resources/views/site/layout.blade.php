@php
    $club = config('club.name');
    $contact = App\Models\Setting::contact();
    $menu = [['site.home', 'Home', []], ['site.coaching', 'Group coaching', []], ['site.membership', 'Membership', []], ['site.page', 'About us', ['about']], ['site.page', 'Contact', ['contact']]];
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
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="top">
    <div class="wide">
        <a href="{{ route('site.home') }}"><img class="logo" src="{{ asset('brand/logo.png') }}" alt="{{ $club }}" height="64"></a>
        <details class="menu">
            <summary>Menu</summary>
            <nav aria-label="Main">
                @foreach ($menu as [$name, $label, $values])
                    <a href="{{ route($name, $values) }}" @if (route($name, $values) === $here) aria-current="page" @endif>{{ $label }}</a>
                @endforeach
                <a href="{{ config('site.booking_url') }}">Book a court</a>
            </nav>
        </details>
        <a class="button" href="{{ route('site.coaching') }}#free-session">Free session</a>
    </div>
</header>

<main id="main">@yield('main')</main>

<footer class="bottom">
    <div class="wide columns">
        <div>
            <h2>{{ $club }}</h2>
            <p>{{ $club }} Centre is run by {{ config('site.company') }}. Coaching is provided by Tennis Focus Academy.</p>
        </div>
        <div>
            <h2>Find us</h2>
            <address>{{ $contact['address'] }}</address>
            <p>
                @if ($contact['phone'])<a href="tel:{{ $contact['phone'] }}">{{ App\Support\Phone::show($contact['phone']) }}</a><br>@endif
                @if ($contact['email'])<a href="mailto:{{ $contact['email'] }}">{{ $contact['email'] }}</a>@endif
            </p>
        </div>
        <ul>
            <li><a href="{{ route('site.page', 'terms') }}">Terms and conditions</a></li>
            <li><a href="{{ route('site.page', 'privacy-policy') }}">Privacy policy</a></li>
            <li><a href="{{ route('site.page', 'refund-policy') }}">Refunds and cancellation</a></li>
            @foreach (config('site.social') as $name => $link)<li><a href="{{ $link }}">{{ $name }}</a></li>@endforeach
        </ul>
    </div>
    <p class="wide small">&copy; {{ now()->year }} {{ config('site.company') }}</p>
</footer>
<script>
    // On wide screens the menu is always open. Without JavaScript it still opens with a click.
    const menu = document.querySelector('.menu'), wide = matchMedia('(min-width: 900px)');
    const set = () => { menu.open = wide.matches; };
    set(); wide.addEventListener('change', set);
    // Checks each answer when someone leaves it and again on submit, and says under the field what is missing.
    // The server checks everything too, so the forms also work without JavaScript.
    const problem = (field) => {
        const { validity: v, dataset } = field;
        if (v.valid) return field.required && !['checkbox', 'radio'].includes(field.type) && !field.value.trim() ? 'Please fill this in.' : '';
        if (v.valueMissing) return field.type === 'checkbox' ? 'Please tick this box to continue.' : field.type === 'radio' ? 'Please choose one.' : 'Please fill this in.';
        if (field.type === 'date') return 'Enter a valid date in the past.';
        return dataset.wrong || field.validationMessage;
    };
    const show = (field) => {
        const text = problem(field), box = field.closest('.field') || field.closest('.tick');
        const place = box.classList.contains('tick') ? box.nextElementSibling : box.querySelector('.error');
        const old = place?.classList.contains('error') ? place : null;
        text ? field.setAttribute('aria-invalid', 'true') : field.removeAttribute('aria-invalid');
        if (!text) return old?.remove(), true;
        const note = old || Object.assign(document.createElement('p'), { className: 'error' });
        note.textContent = text;
        if (!old) box.classList.contains('tick') ? box.after(note) : box.append(note);
        return false;
    };
    document.querySelectorAll('main form').forEach((form) => {
        const fields = [...form.querySelectorAll('.field input, .field textarea, .tick input[required]')];
        const days = form.querySelector('[name="days[]"]');
        form.noValidate = true;
        fields.forEach((field) => {
            const typed = !['checkbox', 'radio'].includes(field.type);
            if (typed) field.addEventListener('blur', () => { if (field.value || field.hasAttribute('aria-invalid')) show(field); });
            field.addEventListener(typed ? 'input' : 'change', () => { if (!typed || field.hasAttribute('aria-invalid')) show(field); });
        });
        form.addEventListener('submit', (event) => {
            const wrong = fields.filter((field) => !show(field));
            if (days && !form.querySelector('[name="days[]"]:checked')) {
                const box = days.closest('.field');
                if (!box.querySelector('.error')) box.append(Object.assign(document.createElement('p'), { className: 'error', textContent: 'Please choose at least one day.' }));
                wrong.push(days);
            }
            if (wrong.length) {
                event.preventDefault();
                return wrong[0].focus();
            }
            form.querySelector('button').disabled = true;
        });
    });
    addEventListener('pageshow', () => document.querySelectorAll('form button').forEach((button) => { button.disabled = false; }));
</script>
</body>
</html>
