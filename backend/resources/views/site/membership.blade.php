@extends(App\Support\SiteLink::layout())
@section('title', 'Membership')
@section('main')
@include('site.head', ['title' => 'Our monthly plans', 'lead' => 'We want you to enjoy your tennis and play as much as you can! Flexible coaching programmes and court membership options to suit all players.', 'picture' => 'adults'])
<div class="wide space">
    @if ($plans->isEmpty())
        <p class="notice">There are no plans on sale at the moment. Please <a href="{{ route('site.page', 'contact') }}" target="_top">contact us</a>.</p>
    @else
        @include('site.plans')
    @endif
</div>
@endsection
