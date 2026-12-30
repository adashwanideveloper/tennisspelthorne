@php
    $type ??= 'text'; $optional ??= false; $auto ??= 'off'; $hint ??= null;
    $describedBy = trim(($errors->has($name) ? "{$name}-error " : '').($hint ? "{$name}-hint" : ''));
@endphp
<div class="field">
    <label for="{{ $name }}">{{ $label }}@if ($optional) <span class="quiet">(optional)</span>@endif</label>
    @if ($type === 'textarea')
        <textarea id="{{ $name }}" name="{{ $name }}" rows="3" @required(! $optional) @if ($errors->has($name)) aria-invalid="true" @endif @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif>{{ old($name) }}</textarea>
    @else
        <input id="{{ $name }}" name="{{ $name }}" type="{{ $type }}" value="{{ old($name) }}" autocomplete="{{ $auto }}" @required(! $optional) @if ($errors->has($name)) aria-invalid="true" @endif @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif>
    @endif
    @if ($hint)<p class="hint" id="{{ $name }}-hint">{{ $hint }}</p>@endif
    @error($name)<p class="error" id="{{ $name }}-error">{{ $message }}</p>@enderror
</div>
