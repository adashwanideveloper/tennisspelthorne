@php use App\Support\Money; use App\Support\SiteLink; use Illuminate\Support\Carbon; @endphp
@extends(App\Support\SiteLink::layout())
@section('title', 'Book a session')
@section('description', 'See the free places of the next three weeks and book a trial or a class online.')
@section('main')
<div class="wide space booking">
    <h1>Book a session</h1>
    <p class="lead">Beginners start with a trial. Members and guests choose a class.</p>

    <nav class="tabs" aria-label="Type of session">
        @foreach (['trial' => 'Trials for beginners', 'class' => 'Classes'] as $key => $label)
            <a href="{{ SiteLink::to('site.book', ['kind' => $key]) }}" @if ($kind === $key) aria-current="true" @endif>{{ $label }}</a>
        @endforeach
    </nav>

    @if ($days->isEmpty())
        <p class="notice">There are no free places in the next three weeks. Please look again soon or <a href="{{ route('site.page', 'contact') }}" target="_top">contact us</a>.</p>
    @else
        <nav class="days" aria-label="Day">
            @foreach ($days->keys() as $date)
                @php($when = Carbon::parse($date))
                <a href="{{ SiteLink::to('site.book', ['kind' => $kind, 'day' => $date]) }}" @if ($date === $day) aria-current="date" @endif aria-label="{{ $when->format('l j F') }}"><span>{{ $when->format('D') }}</span><strong>{{ $when->format('j') }}</strong><span>{{ $when->format('M') }}</span></a>
            @endforeach
        </nav>
        <h2>{{ Carbon::parse($day)->format('l j F') }}</h2>
        <ul class="sessions">
            @foreach ($days[$day] as $session)
                @php($class = $session->programme)
                <li>
                    <p class="time"><strong>{{ $session->localStart()->format('H:i') }}</strong> {{ $class->duration_minutes }} min</p>
                    <div>
                        <h3><a href="{{ SiteLink::to('site.book.session', ['session' => $session->id]) }}">{{ $class->name }}</a></h3>
                        <p class="quiet">{{ $class->ages() }}, {{ $session->location->name }}{{ $session->coach ? ', with '.$session->coach->user->name : '' }}</p>
                    </div>
                    <p class="cost"><strong>{{ $class->open_to === 'members' ? 'Members' : ($session->nextPrice() > 0 ? Money::show($session->nextPrice()) : 'Free') }}</strong> {{ $session->seatsLeft() }} {{ $session->seatsLeft() === 1 ? 'place' : 'places' }} left</p>
                </li>
            @endforeach
        </ul>
    @endif
</div>
@endsection
