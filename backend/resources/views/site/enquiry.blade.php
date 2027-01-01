@extends('site.bare')
@section('title', 'Ask for a free session')
@section('main')
<section class="card">
    <h2>Ask for a free session</h2>
    @if ($sent)
        <p class="notice good" role="status"><strong>Thank you, we have your request.</strong> We will contact you to agree a day and time.</p>
    @else
        <p class="quiet">Are you new? Try a session with us before you choose a membership.</p>
        @include('site.problems')
        @include('site.enquiry-form', ['action' => App\Support\SiteLink::to('embed.enquiry')])
    @endif
</section>
@endsection
