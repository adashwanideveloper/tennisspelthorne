@extends('site.layout')
@section('title', 'We cannot find that page')
@section('private', '1')
@section('main')
<div class="result-page">
    <section class="result">
        @include('site.icon', ['name' => 'alert', 'class' => 'mark off'])
        <h1>We cannot find that page</h1>
        <p>The address may have changed. Try the menu above, or go back to the home page.</p>
        <p class="buttons"><a class="button" href="{{ route('site.home') }}">Go to the home page</a><a class="button line" href="{{ route('site.book') }}">Book a free session</a></p>
    </section>
</div>
@endsection
