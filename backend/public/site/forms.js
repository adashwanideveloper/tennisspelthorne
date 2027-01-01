// The menu on phones and the forms. The forms also work without JavaScript: the server checks everything too.
(() => {
    const top = document.querySelector('.top'), button = document.querySelector('.menu-button');
    if (button) {
        const turn = (open) => { top.classList.toggle('open', open); button.setAttribute('aria-expanded', open); };
        button.addEventListener('click', () => turn(!top.classList.contains('open')));
        document.addEventListener('click', (event) => { if (!top.contains(event.target) || event.target.closest('.menu a')) turn(false); });
        document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && top.classList.contains('open')) { turn(false); button.focus(); } });
    }

    // The list of contents starts closed on phones.
    const contents = document.querySelector('.contents details');
    if (contents && matchMedia('(max-width: 999px)').matches) contents.open = false;

    // The chosen day is always in sight.
    const day = document.querySelector('.days [aria-current]');
    if (day) day.parentElement.scrollLeft = day.offsetLeft - day.parentElement.offsetLeft - 80;

    // Checks each answer when someone leaves it and again on submit, and says under the field what is missing.
    const problem = (field) => {
        const { validity: v, dataset } = field;
        if (v.valid) return field.required && !['checkbox', 'radio'].includes(field.type) && !field.value.trim() ? 'Please fill this in.' : '';
        if (v.valueMissing) return field.type === 'checkbox' ? 'Please tick this box to continue.' : field.type === 'radio' ? 'Please choose one.' : 'Please fill this in.';
        if (field.type === 'date') return dataset.wrong || 'Enter a valid date in the past.';
        return dataset.wrong || field.validationMessage;
    };
    const show = (field) => {
        const text = problem(field), box = field.closest('.field') || field.closest('.tick');
        const place = box.classList.contains('tick') ? box.nextElementSibling : box.querySelector('.error');
        const old = place?.classList.contains('error') ? place : null;
        text ? field.setAttribute('aria-invalid', 'true') : field.removeAttribute('aria-invalid');
        if (!text) return old?.remove(), true;
        const note = old || Object.assign(document.createElement('p'), { className: 'error' });
        note.textContent = text;
        if (!old) box.classList.contains('tick') ? box.after(note) : box.append(note);
        return false;
    };
    document.querySelectorAll('main form').forEach((form) => {
        const fields = [...form.querySelectorAll('.field input, .field textarea, .tick input[required]')];
        const days = form.querySelector('[name="days[]"]');
        form.noValidate = true;
        fields.forEach((field) => {
            const typed = !['checkbox', 'radio'].includes(field.type);
            if (typed) field.addEventListener('blur', () => { if (field.value || field.hasAttribute('aria-invalid')) show(field); });
            field.addEventListener(typed ? 'input' : 'change', () => { if (!typed || field.hasAttribute('aria-invalid')) show(field); });
        });
        form.addEventListener('submit', (event) => {
            const wrong = fields.filter((field) => !show(field));
            if (days && !form.querySelector('[name="days[]"]:checked')) {
                const box = days.closest('.field');
                if (!box.querySelector('.error')) box.append(Object.assign(document.createElement('p'), { className: 'error', textContent: 'Please choose at least one day.' }));
                wrong.push(days);
            }
            if (wrong.length) {
                event.preventDefault();
                return wrong[0].focus();
            }
            // After the browser has read which button it was.
            setTimeout(() => form.querySelectorAll('button').forEach((button) => { button.disabled = true; }));
        });
    });
    addEventListener('pageshow', () => document.querySelectorAll('form button').forEach((button) => { button.disabled = false; }));

    // "My child" or "Me": only ask for the child's name when there is one.
    const who = document.querySelectorAll('[name="for"]'), child = document.querySelector('[data-child]');
    const ask = () => {
        const mine = document.querySelector('[name="for"]:checked')?.value === 'me';
        child.hidden = mine;
        child.querySelectorAll('input').forEach((field) => { field.required = !mine; });
    };
    if (child) { who.forEach((choice) => choice.addEventListener('change', ask)); ask(); }

    // Inside another website: tells it how high the form is, so it needs no scroll bar.
    if (window.parent !== window) {
        const main = document.getElementById('main');
        const tell = () => parent.postMessage({ spelthorneForm: main.offsetHeight }, '*');
        new ResizeObserver(tell).observe(main);
        tell();
    }
})();
