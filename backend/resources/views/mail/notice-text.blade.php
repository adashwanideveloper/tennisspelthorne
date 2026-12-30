Hello {!! $firstName !!},

{!! $heading !!}

{!! $body !!}

@foreach ($facts as $label => $value)
{!! $label !!}: {!! $value !!}
@endforeach

Open the {!! config('club.name') !!} app to see more.
