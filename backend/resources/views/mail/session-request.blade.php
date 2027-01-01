@extends('mail.layout')
@section('body')
@if ($forClub)
<p style="margin:0 0 16px">{{ $entry->name }} asked for a free session on the website.</p>
@else
<p style="margin:0 0 16px">Hello {{ $entry->first_name }},</p>
<p style="margin:0 0 16px">Thank you for asking about a free session. We will contact you to agree a day and time. You can also <a href="{{ route('site.book') }}" style="color:#0069A8">choose a date yourself</a>.</p>
@endif
<p style="margin:0">Reference: {{ $entry->code }}<br>
Session: {{ $entry->programme }}<br>
Experience: {{ $entry->experience }}<br>
Convenient days: {{ $entry->days }}<br>
Phone: {{ $entry->phone }}<br>
Email: {{ $entry->email }}</p>
@if ($forClub && $entry->heard_from)<p style="margin:16px 0 0">Heard about us: {{ $entry->heard_from }}</p>@endif
@if ($entry->message)<p style="margin:16px 0 0;white-space:pre-line">{{ $entry->message }}</p>@endif
@endsection
