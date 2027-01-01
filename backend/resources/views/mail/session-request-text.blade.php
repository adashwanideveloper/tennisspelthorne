@if ($forClub)
{!! $entry->name !!} asked for a free session on the website.
@else
Hello {!! $entry->first_name !!},

Thank you for asking about a free session. We will contact you to agree a day and time. You can also choose a date yourself: {{ route('site.book') }}
@endif

Reference: {{ $entry->code }}
Session: {!! $entry->programme !!}
Experience: {{ $entry->experience }}
Convenient days: {{ $entry->days }}
Phone: {!! $entry->phone !!}
Email: {!! $entry->email !!}
@if ($forClub && $entry->heard_from)
Heard about us: {!! $entry->heard_from !!}
@endif

{!! $entry->message !!}
