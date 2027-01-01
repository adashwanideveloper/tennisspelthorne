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
@if ($button)
<p style="margin:0 0 20px"><a href="{{ $button[1] }}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#0069A8;color:#FFFFFF;font-weight:700;text-decoration:none">{{ $button[0] }}</a></p>
@endif
@if ($inApp === 'new')
<p style="margin:0;padding:14px 16px;border-radius:10px;background:#F1F6FA">See and change it in <a href="{{ route('site.home') }}#app" style="color:#0069A8">our app</a>. Choose <strong>Log in with a code</strong> and enter this email address. You need no password.</p>
@elseif ($inApp)
<p style="margin:0;color:#52606D;font-size:14px">Open the <a href="{{ route('site.home') }}#app" style="color:#0069A8">{{ config('club.name') }} app</a> to see more.</p>
@endif
@endsection
