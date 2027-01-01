{{-- The top of every page below the home page. Inside other websites it is only the title. --}}
@php
    $embedded = App\Http\Middleware\EnsureFormKey::keep() !== [];
    $picture ??= null; $lead ??= null; $back ??= null;
@endphp
<div @class(['head', 'has-picture' => $picture && ! $embedded])>
    <div class="wide">
        @if ($back)<a class="back" href="{{ $back[0] }}">@include('site.icon', ['name' => 'back']){{ $back[1] }}</a>@endif
        <h1>{{ $title }}</h1>
        @if ($lead)<p>{{ $lead }}</p>@endif
    </div>
    @if ($picture && ! $embedded)<img src="{{ asset("site/img/{$picture}.jpg") }}?v=2" alt="" width="1200" height="800">@endif
</div>
