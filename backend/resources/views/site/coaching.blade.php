@extends('site.layout')
@section('title', $page->title)
@section('main')
@php
    $list = fn (string $key) => array_combine(config("site.{$key}"), config("site.{$key}"));
    $programme = is_string(request('programme')) ? request('programme') : config('site.programmes.0');
@endphp
<div class="wide space beside">
    <article class="text">
        <h1>{{ $page->title }}</h1>
        {{ App\Support\PageText::html($page->body) }}
        <p><a class="button line" href="{{ route('site.membership') }}">See memberships</a></p>
    </article>

    <section class="card" id="free-session">
        <h2>Book your free session</h2>
        @if (session('sent'))
            <p class="notice good" role="status"><strong>Thank you, we have your request.</strong> We will contact you to agree a day and time.</p>
        @else
            <p class="quiet">Try a session with us before you choose a membership.</p>
            @include('site.problems')
            <form method="post" action="{{ route('site.request-session') }}#free-session">
                @csrf
                <p class="trap" aria-hidden="true"><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off"></label></p>
                @include('site.choices', ['name' => 'programme', 'label' => 'What would you like to try?', 'options' => $list('programmes'), 'value' => $programme])
                <div class="pair">
                    @include('site.field', ['name' => 'first_name', 'label' => 'First name', 'example' => 'Anna', 'auto' => 'given-name'])
                    @include('site.field', ['name' => 'last_name', 'label' => 'Last name', 'example' => 'Smith', 'auto' => 'family-name'])
                </div>
                @include('site.field', ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'example' => 'name@example.com', 'auto' => 'email'])
                @include('site.field', ['name' => 'phone', 'label' => 'Mobile phone', 'type' => 'tel', 'example' => '07700 900123', 'auto' => 'tel'])
                @include('site.choices', ['name' => 'experience', 'label' => 'Your experience', 'options' => $list('experience')])
                @include('site.choices', ['name' => 'days', 'label' => 'Most convenient days', 'options' => $list('days'), 'many' => true])
                @include('site.field', ['name' => 'message', 'label' => 'Any other relevant information?', 'type' => 'textarea', 'example' => 'For example: the age of your child, or an injury we should know about', 'optional' => true])
                @include('site.field', ['name' => 'heard_from', 'label' => 'How did you hear about us?', 'example' => 'For example: a friend, Google, school', 'optional' => true])
                <button class="button">Send my request</button>
                <p class="hint">We use these details to arrange your session. See our <a href="{{ route('site.page', 'privacy-policy') }}">privacy policy</a>.</p>
            </form>
        @endif
    </section>
</div>
@endsection
