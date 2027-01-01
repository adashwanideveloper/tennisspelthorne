@php use App\Support\Money; use App\Support\SiteLink; @endphp
@extends(App\Support\SiteLink::layout())
@section('title', 'Book a free session')
@section('description', 'New to tennis or pickleball? Choose a date in the next three weeks and book your first session online.')
@section('main')
@include('site.head', ['title' => 'Book a free session', 'lead' => 'For new players. Choose a date, tell us who will play, and come along.'])
<div class="wide space with-side">
    <div>
        @if (count($groups) > 1)
            <nav class="filter" aria-label="Group">
                <a href="{{ SiteLink::to('site.book') }}" @if (! $group) aria-current="true" @endif>Everyone</a>
                @foreach ($groups as $key => $label)
                    <a href="{{ SiteLink::to('site.book', ['group' => $key]) }}" @if ($group === $key) aria-current="true" @endif>{{ $label }}</a>
                @endforeach
            </nav>
        @endif

        @forelse ($weeks as $week => $sessions)
            <section class="day">
                <h2>{{ $week }}</h2>
                <ul class="sessions">
                    @foreach ($sessions as $session)
                        @php($trial = $session->programme)
                        <li>
                            @include('site.date', ['when' => $session->localStart()])
                            <div>
                                <h3><a href="{{ SiteLink::to('site.book.session', ['session' => $session->id]) }}">{{ $trial->name }}</a></h3>
                                <p>{{ $session->times() }}</p>
                                <p>{{ $trial->ages() }}, {{ $session->location->name }}</p>
                            </div>
                            <p class="cost"><strong>{{ $session->nextPrice() > 0 ? Money::show($session->nextPrice()) : 'Free' }}</strong> {{ $session->placesLeft() }}</p>
                            @include('site.icon', ['name' => 'chevron'])
                        </li>
                    @endforeach
                </ul>
            </section>
        @empty
            <div class="notice">
                <p>{{ $group ? 'There is no free session for '.$groups[$group] : 'There are no free sessions' }} in the next three weeks. Tell us what suits you and we will find one.</p>
                <p class="buttons"><a class="button" href="{{ route('site.coaching') }}#free-session" target="_top">Send us a request</a>@if ($group && count($groups) > 1)<a class="button line" href="{{ SiteLink::to('site.book') }}">See the other groups</a>@endif</p>
            </div>
        @endforelse
    </div>

    <aside>
        @include('site.players')
        @if ($weeks->isNotEmpty())
            <section class="side">
                @include('site.icon', ['name' => 'calendar'])
                <h2>No day that suits you?</h2>
                <p>Tell us which days are best, and we will find a session for you.</p>
                <p><a class="button line" href="{{ route('site.coaching') }}#free-session" target="_top">Send us a request</a></p>
            </section>
        @endif
    </aside>
</div>
@endsection
