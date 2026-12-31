@extends('site.bare')
@section('title', 'Book your free session')
@section('main')
<section class="card">
    <h2>Book your free session</h2>
    @if ($sent)
        <p class="notice good" role="status"><strong>Thank you, we have your request.</strong> We will contact you to agree a day and time.</p>
    @else
        <p class="quiet">Try a session with us before you choose a membership.</p>
        @include('site.problems')
        @include('site.enquiry-form', ['action' => App\Support\SiteLink::to('embed.enquiry')])
    @endif
</section>
@endsection
