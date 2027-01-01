@extends('site.layout')
@section('title', $page->title)
@section('main')
@php([$intro, $parts] = collect(App\Support\PageText::parts($page->body))->partition(fn (array $part) => $part['title'] === null))
@include('site.head', ['title' => $page->title, 'picture' => 'juniors'])
<div class="wide space coaching">
    <div class="text intro">@foreach ($intro as $part){{ $part['html'] }}@endforeach</div>
    <div class="parts">
        @foreach ($parts as $part)
            <section><h2>{{ $part['title'] }}</h2>{{ $part['html'] }}</section>
        @endforeach
    </div>
    <p class="buttons"><a class="button" href="{{ route('site.classes') }}">See the timetable</a><a class="button line" href="{{ route('site.membership') }}">See memberships</a></p>
</div>

<div class="tint">
    <div class="wide space ask" id="free-session">
        <div class="text">
            <h2>Ask for a free session</h2>
            <p>Are you new? Tell us what you would like to try and which days suit you. We find a session and contact you.</p>
            <p>You can also choose a date yourself. It is booked straight away.</p>
            <p><a class="button line" href="{{ route('site.book') }}">See the free sessions</a></p>
        </div>
        <section class="card">
            @if (session('sent'))
                <p class="notice good" role="status"><strong>Thank you, we have your request.</strong> We will contact you to agree a day and time.</p>
            @else
                @include('site.problems')
                @include('site.enquiry-form', ['action' => route('site.request-session').'#free-session'])
            @endif
        </section>
    </div>
</div>
@endsection
