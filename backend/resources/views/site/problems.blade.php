@if ($errors->has('registered'))
    <div class="notice known" role="alert">
        <p><strong>Welcome back!</strong> {{ $errors->first('registered') }}</p>
        @include('site.store-links')
    </div>
@elseif (session('problem') || $errors->any())
    <p class="notice bad" role="alert">{{ session('problem') ?? ($errors->first('session') ?: 'Please check the marked fields below.') }}</p>
@endif
