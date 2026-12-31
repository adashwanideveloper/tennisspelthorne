{{-- A form inside another website: no menu and no footer. --}}
<!doctype html>
<html lang="en-GB">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', config('club.name'))</title>
    <meta name="robots" content="noindex">
    <link rel="stylesheet" href="{{ asset('site/site.css') }}?v={{ filemtime(public_path('site/site.css')) }}">
</head>
<body class="embedded">
<main id="main">@yield('main')</main>
@include('site.scripts')
</body>
</html>
