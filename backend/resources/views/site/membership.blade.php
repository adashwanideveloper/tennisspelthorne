@extends(App\Support\SiteLink::layout())
@section('title', 'Membership')
@section('main')
<div class="wide space">
    <h1>Our monthly plans</h1>
    <p class="lead">We want you to enjoy your tennis and play as much as you can! Flexible coaching programmes and court membership options to suit all players.</p>
    @if ($plans->isEmpty())
        <p>There are no plans on sale at the moment. Please <a href="{{ route('site.page', 'contact') }}">contact us</a>.</p>
    @else
        @include('site.plans', ['full' => true])
    @endif
    <p>Not sure yet? <a href="{{ App\Support\SiteLink::to('site.book') }}">Book a trial</a> first.</p>
</div>
@endsection
