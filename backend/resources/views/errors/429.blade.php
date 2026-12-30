@extends('site.layout')
@section('title', 'Too many tries')
@section('private', '1')
@section('main')
<div class="wide space text">
    <h1>Too many tries</h1>
    <p>Please wait a minute and try again.</p>
    <p><a class="button" href="{{ route('site.home') }}">Go to the home page</a></p>
</div>
@endsection
