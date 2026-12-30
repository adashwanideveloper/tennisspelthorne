@extends('site.layout')
@section('title', 'We cannot find that page')
@section('private', '1')
@section('main')
<div class="wide space text">
    <h1>We cannot find that page</h1>
    <p>The address may have changed. Try the menu above, or go back to the home page.</p>
    <p><a class="button" href="{{ route('site.home') }}">Go to the home page</a></p>
</div>
@endsection
