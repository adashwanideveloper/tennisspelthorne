{{-- A day as a leaf of a calendar. --}}
<span class="leaf" aria-hidden="true"><span>{{ $when->format('D') }}</span><strong>{{ $when->format('j') }}</strong><small>{{ $when->format('M') }}</small></span><span class="unseen">{{ $when->format('l j F') }}</span>
