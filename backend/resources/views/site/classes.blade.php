@php use App\Support\Money; use Illuminate\Support\Carbon; @endphp
@extends('site.layout')
@section('title', 'Timetable')
@section('description', 'All tennis and pickleball classes of the next three weeks in Ashford and Staines.')
@section('main')
@include('site.head', ['title' => 'Timetable', 'lead' => 'Our classes in the next three weeks. Players book them in our app.'])
<div class="wide space with-side">
    <div>
        @if ($days->isEmpty())
            <p class="notice">There are no classes in the next three weeks. Please look again soon.</p>
        @else
            <nav class="days" aria-label="Day">
                @foreach ($days->keys() as $date)
                    @php($when = Carbon::parse($date))
                    <a href="{{ route('site.classes', ['day' => $date]) }}" @if ($date === $day) aria-current="date" @endif aria-label="{{ $when->format('l j F') }}"><span>{{ $when->format('D') }}</span><strong>{{ $when->format('j') }}</strong><span>{{ $when->format('M') }}</span></a>
                @endforeach
            </nav>
            <section class="day">
                <h2>{{ Carbon::parse($day)->format('l j F') }}</h2>
                <ul class="sessions plain">
                    @foreach ($days[$day] as $session)
                        @php($class = $session->programme)
                        <li>
                            <p class="time"><strong>{{ $session->localStart()->format('H:i') }}</strong> {{ $class->duration_minutes }} min</p>
                            <div>
                                <h3>{{ $class->name }}</h3>
                                <p>{{ $class->ages() }}, {{ mb_strtolower($class->level->label()) }}</p>
                                <p>{{ $session->location->name }}{{ $session->coach ? ', with '.$session->coach->user->name : '' }}</p>
                            </div>
                            <p class="cost"><strong>{{ $class->open_to === 'members' ? 'Members' : ($class->price_pence > 0 ? Money::show($class->price_pence) : 'Free') }}</strong> {{ $session->placesLeft() }}</p>
                        </li>
                    @endforeach
                </ul>
            </section>
        @endif
    </div>

    <aside>
        @include('site.players', ['text' => 'Book, move and cancel your classes in our app.'])
        <section class="side">
            @include('site.icon', ['name' => 'calendar'])
            <h2>New here?</h2>
            <p>Start with a free session. The coach then tells you which class suits you.</p>
            <p><a class="button line" href="{{ route('site.book') }}">Book a free session</a></p>
        </section>
    </aside>
</div>
@endsection
