{{-- Registered families use the app, not the website. --}}
<section class="side">
    @include('site.icon', ['name' => 'mobile'])
    <h2>{{ $title ?? 'Already a player?' }}</h2>
    <p>{{ $text ?? 'This page is for new players. If you are registered, please book in our app.' }} Choose "Log in with a code". You need no password.</p>
    @include('site.store-links', ['look' => 'line'])
</section>
