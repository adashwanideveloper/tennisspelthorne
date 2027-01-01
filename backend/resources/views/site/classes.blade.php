@php use App\Support\Money; @endphp
@extends('site.layout')
@section('title', 'Timetable')
@section('description', 'All tennis and pickleball classes of the next three weeks in Ashford and Staines.')
@section('main')
@include('site.head', ['title' => 'Timetable', 'lead' => 'Our classes in the next three weeks. Players book them in our app.'])
<div class="wide space with-side">
    <div>
        @if (count($sessions) === 0)
            <p class="notice">There are no classes in the next three weeks. Please look again soon.</p>
        @else
            <nav class="filter" aria-label="Dates">
                @foreach ($weeks as $number => $label)
                    <a href="{{ route('site.classes', $number ? ['week' => $number] : []) }}" @if ($number === $week) aria-current="true" @endif>{{ $label }}</a>
                @endforeach
            </nav>
            <ul class="sessions plain">
                @foreach ($sessions as $session)
                    @php($class = $session->programme)
                    <li>
                        @include('site.date', ['when' => $session->localStart()])
                        <div>
                            <h2>{{ $class->name }}</h2>
                            <p>{{ $session->times() }}</p>
                            <p>{{ $class->ages() }}, {{ mb_strtolower($class->level->label()) }}</p>
                            <p>{{ $session->location->name }}{{ $session->coach ? ', with '.$session->coach->user->name : '' }}</p>
                        </div>
                        <p class="cost"><strong>{{ $class->open_to === 'members' ? 'Members' : ($class->price_pence > 0 ? Money::show($class->price_pence) : 'Free') }}</strong> {{ $session->placesLeft() }}</p>
                    </li>
                @endforeach
            </ul>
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
