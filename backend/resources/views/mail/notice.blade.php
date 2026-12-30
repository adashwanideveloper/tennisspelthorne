@extends('mail.layout')
@section('body')
<p style="margin:0 0 16px">Hello {{ $firstName }},</p>
<p style="margin:0 0 8px;font-size:20px;font-weight:700">{{ $heading }}</p>
<p style="margin:0 0 16px">{!! nl2br(e($body)) !!}</p>
@if ($facts)
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:15px">
@foreach ($facts as $label => $value)
<tr><td style="padding:8px 16px 8px 0;border-top:1px solid #E1E7EC;color:#52606D;vertical-align:top;white-space:nowrap">{{ $label }}</td><td style="padding:8px 0;border-top:1px solid #E1E7EC;font-weight:600">{{ $value }}</td></tr>
@endforeach
</table>
@endif
<p style="margin:0;color:#52606D;font-size:14px">Open the {{ config('club.name') }} app to see more.</p>
@endsection
