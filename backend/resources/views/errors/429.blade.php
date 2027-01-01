@extends('site.layout')
@section('title', 'Too many tries')
@section('private', '1')
@section('main')
<div class="result-page">
    <section class="result">
        @include('site.icon', ['name' => 'clock', 'class' => 'mark off'])
        <h1>Too many tries</h1>
        <p>Please wait a minute and try again.</p>
        <p><a class="button" href="{{ route('site.home') }}">Go to the home page</a></p>
    </section>
</div>
@endsection
