@extends('site.layout')
@section('title', $page->title)
@section('main')
@php([$intro, $parts] = collect(App\Support\PageText::parts($page->body))->partition(fn (array $part) => $part['title'] === null))
@include('site.head', ['title' => $page->title])
<div class="wide space">
    <div class="split">
        <div class="text intro">@foreach ($intro as $part){{ $part['html'] }}@endforeach</div>
        <img src="{{ asset('site/img/coaching.jpg') }}?v=2" alt="A girl lying on court behind a row of tennis balls" width="1900" height="1308">
    </div>
    <div class="parts">
        @foreach ($parts as $part)
            <section><h2>{{ $part['title'] }}</h2>{{ $part['html'] }}</section>
        @endforeach
    </div>
    <p class="buttons"><a class="button" href="{{ route('site.book') }}">Book a free session</a><a class="button line" href="{{ route('site.page', 'contact') }}">Contact us</a></p>
</div>
@endsection
