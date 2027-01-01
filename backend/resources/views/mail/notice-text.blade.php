Hello {!! $firstName !!},

{!! $heading !!}

{!! $body !!}

@foreach ($facts as $label => $value)
{!! $label !!}: {!! $value !!}
@endforeach

@if ($button)
{!! $button[0] !!}: {!! $button[1] !!}

@endif
@if ($inApp === 'new')
See and change it in our app. Choose "Log in with a code" and enter this email address. You need no password: {{ route('site.home') }}#app
@elseif ($inApp)
Open the {!! config('club.name') !!} app to see more: {{ route('site.home') }}#app
@endif
