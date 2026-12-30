@extends('mail.layout')
@section('body')
<p style="margin:0 0 16px">Hello {{ $firstName }},</p>
<p style="margin:0 0 20px">{{ $reason }}</p>
<p style="margin:0 0 20px;font-size:36px;font-weight:700;letter-spacing:8px">{{ $code }}</p>
<p style="margin:0;color:#56647A;font-size:14px">The code works for {{ $minutes }} minutes. If you did not ask for it, you can ignore this email.</p>
@endsection
