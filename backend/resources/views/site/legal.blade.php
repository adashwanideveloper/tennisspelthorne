@extends('site.layout')
@section('title', $page->title)
@section('main')
@php($parts = App\Support\PageText::parts($page->body))
@php($titles = array_filter(array_column($parts, 'title')))
@include('site.head', ['title' => $page->title, 'lead' => 'Last updated '.$page->updated_at->format('j F Y')])
<div class="wide space legal-page">
    @if (count($titles) > 3)
        <nav class="contents" aria-labelledby="contents">
            <details open>
                <summary id="contents">On this page</summary>
                <ol>@foreach ($parts as $n => $part)@if ($part['title'] !== null)<li><a href="#part-{{ $n }}">{{ preg_replace('/^\d+[.)]\s*/', '', $part['title']) }}</a></li>@endif @endforeach</ol>
            </details>
        </nav>
    @endif
    <article class="text">
        @foreach ($parts as $n => $part)
            <section id="part-{{ $n }}">@if ($part['title'] !== null)<h2>{{ $part['title'] }}</h2>@endif{{ $part['html'] }}</section>
        @endforeach
    </article>
</div>
@endsection
