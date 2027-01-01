Hello {!! $firstName !!},

{!! $heading !!}

{!! $body !!}

@foreach ($facts as $label => $value)
{!! $label !!}: {!! $value !!}
@endforeach

@if ($button)
{!! $button[0] !!}: {!! $button[1] !!}

@endif
Open the {!! config('club.name') !!} app to see more: {{ route('site.home') }}#app
