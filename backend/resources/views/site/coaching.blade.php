@extends('site.layout')
@section('title', $page->title)
@section('main')
<div class="wide space beside">
    <article class="text">
        <h1>{{ $page->title }}</h1>
        {{ App\Support\PageText::html($page->body) }}
        <p><a class="button line" href="{{ route('site.membership') }}">See memberships</a></p>
    </article>

    <section class="card" id="free-session">
        <h2>Book your free session</h2>
        @if (session('sent'))
            <p class="notice good" role="status"><strong>Thank you, we have your request.</strong> We will contact you to agree a day and time.</p>
        @else
            <p class="quiet">Try a session with us before you choose a membership.</p>
            @include('site.problems')
            @include('site.enquiry-form', ['action' => route('site.request-session').'#free-session'])
        @endif
    </section>
</div>
@endsection
