@extends('site.layout')
@section('title', 'This page was open for too long')
@section('private', '1')
@section('main')
<div class="result-page">
    <section class="result">
        @include('site.icon', ['name' => 'clock', 'class' => 'mark off'])
        <h1>This page was open for too long</h1>
        <p>Please go back, reload the page and send the form again.</p>
        <p><a class="button" href="{{ route('site.home') }}">Go to the home page</a></p>
    </section>
</div>
@endsection
