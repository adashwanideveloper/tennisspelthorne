@extends('site.layout')
@section('title', 'Delete your account')
@section('main')
@php($email = App\Models\Setting::contact()['email'])
@include('site.head', ['title' => 'Delete your account', 'lead' => 'You can do it yourself in the app, or ask us.'])
<div class="wide space">
    <div class="parts two">
        <section><h2>In the app</h2><p>Open <strong>Account</strong>, choose <strong>Delete account</strong>, and confirm. It happens straight away.</p></section>
        <section><h2>Without the app</h2><p>Write to <a href="mailto:{{ $email }}?subject=Delete%20my%20account">{!! str_replace('@', '<wbr>@', e($email)) !!}</a> from the email address of your account. We delete it within 30 days and confirm by email.</p></section>
        <section><h2>What is deleted</h2><p>Your details, your children's profiles and photos, bookings, trial results, memberships and messages. Running memberships end on that day and cards are no longer charged. This cannot be undone.</p></section>
        <section><h2>What stays</h2><p>The records of your payments, with your name, the amount and the date. Tax law asks us to keep them. They no longer hold your children's names or your email address.</p></section>
    </div>
</div>
@endsection
