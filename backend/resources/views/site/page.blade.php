@extends('site.layout')
@section('title', $page->title)
@section('main')
<article class="wide space text">
    <h1>{{ $page->title }}</h1>
    {{ App\Support\PageText::html($page->body) }}
    @if ($page->slug === 'contact')
        @php $contact = App\Models\Setting::contact(); @endphp
        <dl class="facts">
            @if ($contact['phone'])<div><dt>Phone</dt><dd><a href="tel:{{ $contact['phone'] }}">{{ App\Support\Phone::show($contact['phone']) }}</a></dd></div>@endif
            @if ($contact['email'])<div><dt>Email</dt><dd><a href="mailto:{{ $contact['email'] }}">{{ $contact['email'] }}</a></dd></div>@endif
            @if ($contact['address'])<div><dt>Address</dt><dd><address>{{ $contact['address'] }}</address><a href="https://www.google.com/maps/search/?api=1&amp;query={{ urlencode(config('club.name').' '.$contact['address']) }}">Open in Google Maps</a></dd></div>@endif
        </dl>
    @elseif (in_array($page->slug, ['terms', 'privacy', 'refunds']))
        <p class="quiet">Last updated {{ $page->updated_at->format('j F Y') }}</p>
    @endif
</article>
@endsection
