@php
    $type ??= 'text'; $optional ??= false; $auto ??= 'off'; $hint ??= null; $example ??= null; $value ??= null; $from ??= '1920-01-01'; $until ??= now()->subDay()->toDateString();
    $describedBy = trim(($errors->has($name) ? "{$name}-error " : '').($hint ? "{$name}-hint" : ''));
@endphp
<div class="field">
    <label for="{{ $name }}">{{ $label }}@if ($optional) <span class="quiet">(optional)</span>@endif</label>
    @if ($type === 'textarea')
        <textarea id="{{ $name }}" name="{{ $name }}" rows="3" placeholder="{{ $example }}" maxlength="1000" @required(! $optional) @if ($errors->has($name)) aria-invalid="true" @endif @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif>{{ old($name) }}</textarea>
    @else
        <input id="{{ $name }}" name="{{ $name }}" type="{{ $type === 'code' ? 'text' : $type }}" value="{{ old($name, $value) }}" autocomplete="{{ $auto }}" @if ($example) placeholder="{{ $example }}" @endif @if ($type === 'date') max="{{ $until }}" min="{{ $from }}" @if ($from !== '1920-01-01') data-wrong="Please choose a day from today up to two months ahead." @endif @elseif ($type === 'code') inputmode="numeric" pattern="[0-9]{6}" maxlength="6" data-wrong="Enter the six numbers of the code." @elseif ($type === 'tel') inputmode="tel" pattern="[+]?[0-9 \(\)\-]{10,20}" data-wrong="Enter a valid phone number, for example 07700 900123." @elseif ($type === 'email') pattern="[^@\s]+@[^@\s]+\.[^@\s.]{2,}" data-wrong="Enter a valid email address, for example name@example.com." @endif @required(! $optional) @if ($errors->has($name)) aria-invalid="true" @endif @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif>
    @endif
    @if ($hint)<p class="hint" id="{{ $name }}-hint">{{ $hint }}</p>@endif
    @error($name)<p class="error" id="{{ $name }}-error">{{ $message }}</p>@enderror
</div>
