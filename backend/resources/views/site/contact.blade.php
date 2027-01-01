@extends('site.layout')
@section('title', $page->title)
@section('main')
@php($contact = App\Models\Setting::contact())
@include('site.head', ['title' => $page->title])
<div class="wide space contact">
    <div class="text intro">{{ App\Support\PageText::html($page->body) }}</div>
    <ul class="ways">
        @if ($contact['phone'])<li>@include('site.icon', ['name' => 'phone'])<div><h2>Call us</h2><p><a href="tel:{{ $contact['phone'] }}">{{ App\Support\Phone::show($contact['phone']) }}</a></p></div></li>@endif
        @if ($contact['email'])<li>@include('site.icon', ['name' => 'mail'])<div><h2>Write to us</h2><p><a href="mailto:{{ $contact['email'] }}">{!! str_replace('@', '<wbr>@', e($contact['email'])) !!}</a></p></div></li>@endif
        @if ($contact['address'])<li>@include('site.icon', ['name' => 'pin'])<div><h2>Visit us</h2><address>{{ $contact['address'] }}</address><p><a href="https://www.google.com/maps/search/?api=1&amp;query={{ urlencode(config('club.name').' '.$contact['address']) }}">Open in Google Maps</a></p></div></li>@endif
    </ul>
    @if (count($places))
        <h2>Where we play</h2>
        @include('site.places')
    @endif
    <div class="two-sides">
        <section class="side">
            @include('site.icon', ['name' => 'calendar'])
            <h2>New here?</h2>
            <p>Book your first session online. Choose a date, and that is it.</p>
            <p><a class="button line" href="{{ route('site.book') }}">Book a free session</a></p>
        </section>
        @include('site.players', ['text' => 'Your bookings, membership and payments are in our app.'])
    </div>
</div>
@endsection
