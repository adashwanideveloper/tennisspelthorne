@if (session('problem') || $errors->any())
    <p class="notice bad" role="alert">{{ session('problem') ?? ($errors->first('session') ?: 'Please check the marked fields below.') }}</p>
@endif
