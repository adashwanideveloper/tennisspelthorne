@php
    $type ??= 'text'; $optional ??= false; $auto ??= 'off'; $hint ??= null; $example ??= null;
    $describedBy = trim(($errors->has($name) ? "{$name}-error " : '').($hint ? "{$name}-hint" : ''));
@endphp
<div class="field">
    <label for="{{ $name }}">{{ $label }}@if ($optional) <span class="quiet">(optional)</span>@endif</label>
    @if ($type === 'textarea')
        <textarea id="{{ $name }}" name="{{ $name }}" rows="3" placeholder="{{ $example }}" maxlength="1000" @required(! $optional) @if ($errors->has($name)) aria-invalid="true" @endif @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif>{{ old($name) }}</textarea>
    @else
        <input id="{{ $name }}" name="{{ $name }}" type="{{ $type }}" value="{{ old($name) }}" autocomplete="{{ $auto }}" @if ($example) placeholder="{{ $example }}" @endif @if ($type === 'date') max="{{ now()->subDay()->toDateString() }}" min="1920-01-01" @elseif ($type === 'tel') inputmode="tel" pattern="[+]?[0-9 \(\)\-]{10,20}" data-wrong="Enter a valid phone number, for example 07700 900123." @elseif ($type === 'email') pattern="[^@\s]+@[^@\s]+\.[^@\s.]{2,}" data-wrong="Enter a valid email address, for example name@example.com." @endif @required(! $optional) @if ($errors->has($name)) aria-invalid="true" @endif @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif>
    @endif
    @if ($hint)<p class="hint" id="{{ $name }}-hint">{{ $hint }}</p>@endif
    @error($name)<p class="error" id="{{ $name }}-error">{{ $message }}</p>@enderror
</div>
