@extends('mail.layout')
@section('body')
<p style="margin:0 0 16px">Hello {{ $firstName }},</p>
<p style="margin:0 0 16px">We have set up an account for you. To start using it:</p>
<ol style="margin:0 0 16px;padding-left:20px">
<li>Open the {{ config('club.name') }} app and tap Log in. <a href="{{ route('site.home') }}#app" style="color:#0069A8">Get the app</a></li>
<li>Choose "Log in with a code" and enter this email address.</li>
<li>Type the code we send you. You need no password.</li>
</ol>
@endsection
