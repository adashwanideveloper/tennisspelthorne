{{-- The links are saved in the Admin Panel under "Website and app texts". --}}
@php($app = App\Models\Setting::app())
@php($call = App\Models\Setting::contact()['phone'])
@if ($app['ios'] || $app['android'])
    <p class="buttons">
        @if ($app['ios'])<a class="button {{ $look ?? '' }}" href="{{ $app['ios'] }}" target="_top">App for iPhone</a>@endif
        @if ($app['android'])<a class="button {{ $look ?? '' }}" href="{{ $app['android'] }}" target="_top">App for Android</a>@endif
    </p>
@else
    <p class="soon">Coming soon to the App Store and Google Play.@if ($call) Until then, please call <a href="tel:{{ $call }}">{{ App\Support\Phone::show($call) }}</a>.@endif</p>
@endif
